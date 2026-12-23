import { Writable } from 'node:stream';
import { expect } from 'chai';
import sinon from 'sinon';
import { newLogger } from '../../infrastructure/logger/logger';
import { Postgres } from '../../infrastructure/storage/postgres';
import { WatcherRepository } from '../../watcher/repository';
import { WatcherService } from '../../watcher/service';
import type { FoundJob } from '../../watcher/types';

const DAY = 24 * 60 * 60 * 1000;

const job = (id: string, postedOn: string | null = '2026-12-20'): FoundJob => ({
  externalId: id,
  title: `Job ${id}`,
  location: 'Pune',
  url: `https://careers.example.com/job/${id}`,
  postedOn,
});

describe('watcher service', () => {
  let db: Postgres;
  let fetchJobs: sinon.SinonStub;
  let service: WatcherService;
  let logs: string[];
  let userId: string;

  before(() => {
    db = new Postgres(process.env.DB_URI!);
  });
  after(() => db.close());

  beforeEach(async () => {
    await db.query('DELETE FROM job_postings');
    await db.query('DELETE FROM watchers');
    await db.query('DELETE FROM userdetails');
    [{ id: userId }] = await db.query<{ id: string }>(
      `INSERT INTO userdetails (email) VALUES ('watcher@example.com') RETURNING id`,
    );
    fetchJobs = sinon.stub().resolves([]);
    logs = [];
    const sink = new Writable({
      write(chunk, _enc, done) {
        logs.push(String(chunk));
        done();
      },
    });
    service = new WatcherService(new WatcherRepository(db), fetchJobs, newLogger('info', sink));
  });

  async function addWatcher(
    name: string,
    extra: { status?: 'active' | 'paused'; isActive?: boolean; lastCheckedAt?: Date | null } = {},
  ) {
    const watcher = await db.create('watchers', {
      userId,
      name,
      careersUrl: `https://careers.example.com/${name}`,
      status: extra.status ?? 'active',
      isActive: extra.isActive ?? true,
      lastCheckedAt: extra.lastCheckedAt ?? null,
    });
    return watcher.id;
  }

  const lastChecked = async (id: string) => (await db.findOne('watchers', { id }))!.lastCheckedAt;
  const saved = async (id: string) =>
    (await db.find('job_postings', { watcherId: id })).map((p) => p.externalId).sort();
  const ids = (jobs: FoundJob[]) => jobs.map((j) => j.externalId);

  it('the first check records the jobs already open and reports none', async () => {
    const id = await addWatcher('wipro');
    fetchJobs.resolves([job('1'), job('2')]);

    expect(await service.checkAll()).to.deep.equal({ checked: 1, found: [] });

    expect(await saved(id)).to.deep.equal(['1', '2']);
    expect(await lastChecked(id)).to.be.instanceOf(Date);
  });

  it('reports a job posted since the last check, once', async () => {
    const id = await addWatcher('wipro');
    fetchJobs.resolves([job('1'), job('2')]);
    await service.checkAll(); // baseline

    fetchJobs.resolves([job('3'), job('1'), job('2')]);
    const { found } = await service.checkAll();

    expect(found).to.have.length(1);
    expect(found[0]).to.deep.include({ watcherId: id, watcherName: 'wipro', userId });
    expect(ids(found[0]!.jobs)).to.deep.equal(['3']);
    expect(await saved(id)).to.deep.equal(['1', '2', '3']);

    expect((await service.checkAll()).found).to.deep.equal([]); // not reported again
  });

  it('saves the posting date as the day the site gave', async () => {
    const id = await addWatcher('wipro');
    fetchJobs.resolves([job('1', '2026-12-05'), job('2', null)]);
    await service.checkAll();

    const [dated, undated] = (await db.find('job_postings', { watcherId: id })).sort((a, b) =>
      a.externalId.localeCompare(b.externalId),
    );
    const day = dated!.postedOn!;
    expect([day.getFullYear(), day.getMonth() + 1, day.getDate()]).to.deep.equal([2026, 12, 5]);
    expect(undated!.postedOn).to.equal(null);
  });

  it('finds nothing when no job was posted', async () => {
    await addWatcher('wipro');
    fetchJobs.resolves([job('1')]);
    await service.checkAll();
    expect((await service.checkAll()).found).to.deep.equal([]);
  });

  it('reads back one day from the last check, or from now for the first check', async () => {
    const checked = new Date(Date.now() - 3 * 60 * 60 * 1000);
    await addWatcher('first');
    await addWatcher('later', { lastCheckedAt: checked });

    await service.checkAll();

    const sinceByUrl = new Map(
      fetchJobs.getCalls().map((c) => [c.args[0] as string, (c.args[1] as Date).getTime()]),
    );
    expect(sinceByUrl.get('https://careers.example.com/first')).to.be.closeTo(
      Date.now() - DAY,
      5_000,
    );
    expect(sinceByUrl.get('https://careers.example.com/later')).to.equal(checked.getTime() - DAY);
  });

  it('keeps each watcher’s jobs apart', async () => {
    const a = await addWatcher('a');
    const b = await addWatcher('b');
    fetchJobs.callsFake(async (url: string) => (url.endsWith('/a') ? [job('1')] : [job('9')]));
    await service.checkAll(); // baseline for both

    fetchJobs.callsFake(async () => [job('1'), job('9')]); // now both pages list both jobs
    const { found } = await service.checkAll();

    const byWatcher = new Map(found.map((f) => [f.watcherId, ids(f.jobs)]));
    expect(byWatcher.get(a)).to.deep.equal(['9']);
    expect(byWatcher.get(b)).to.deep.equal(['1']);
  });

  it('one watcher failing does not stop the others, and is left as it was', async () => {
    const broken = await addWatcher('broken');
    const fine = await addWatcher('fine');
    fetchJobs.callsFake(async (url: string) => {
      if (url.endsWith('/broken')) throw new Error('site down');
      return [job('1')];
    });

    await service.checkAll();

    expect(await lastChecked(broken)).to.equal(null);
    expect(await saved(broken)).to.deep.equal([]);
    expect(await saved(fine)).to.deep.equal(['1']);
    expect(logs.join('')).to.contain('[INTERNAL][WATCHER][CHECK] failed');
  });

  it('retries a failed watcher on the next run', async () => {
    const id = await addWatcher('wipro');
    fetchJobs.onFirstCall().rejects(new Error('site down'));
    fetchJobs.onSecondCall().resolves([job('1')]);

    await service.checkAll();
    expect(await lastChecked(id)).to.equal(null);

    await service.checkAll();
    expect(await saved(id)).to.deep.equal(['1']);
  });

  it('skips watchers that are paused or deleted', async () => {
    await addWatcher('paused', { status: 'paused' });
    await addWatcher('deleted', { isActive: false });

    expect(await service.checkAll()).to.deep.equal({ checked: 0, found: [] });
    expect(fetchJobs.called).to.equal(false);
  });
});
