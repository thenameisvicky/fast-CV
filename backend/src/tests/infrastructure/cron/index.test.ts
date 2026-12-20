import { expect } from 'chai';
import pino from 'pino';
import sinon from 'sinon';
import { Cron } from '../../../infrastructure/cron';
import { Postgres } from '../../../infrastructure/storage/postgres';
import type { Schedule } from '../../../infrastructure/cron/types';
import { until } from '../../seed/wire';

const MINUTE = 60_000;

describe('cron wrapper', () => {
  let db: Postgres;
  let crons: Cron[];
  beforeEach(async () => {
    db = new Postgres(process.env.DB_URI!);
    crons = [];
    await db.query('DELETE FROM cron');
  });
  afterEach(async () => {
    await Promise.all(crons.map((c) => c.stop()));
    await db.query('DELETE FROM cron');
    await db.close();
  });

  const boot = async (handler: () => Promise<void>, schedule: Schedule = { everyMinutes: 60 }) => {
    const cron = new Cron(db, pino({ level: 'silent' }), 20);
    cron.register('job', schedule, handler);
    crons.push(cron);
    await cron.start();
    return cron;
  };
  const row = async () => (await db.findOne('cron', { name: 'job' }))!;
  const finished = (status: string) => until(row, (r) => r.lastStatus === status);
  const ticks = () => new Promise((resolve) => setTimeout(resolve, 150));

  it('runs a due cron once, however many workers there are', async () => {
    const handler = sinon.stub().resolves();
    await Promise.all([boot(handler), boot(handler), boot(handler), boot(handler)]);
    await finished('success');
    await ticks();
    expect(handler.callCount).to.equal(1);
  });

  it('keeps its time over a restart', async () => {
    const handler = sinon.stub().resolves();
    const first = await boot(handler);
    const before = await finished('success');
    await first.stop();
    await boot(handler);
    await ticks();
    expect((await row()).nextRunAt).to.deep.equal(before.nextRunAt);
    expect(handler.callCount).to.equal(1);
  });

  it('runs once for all the slots missed while down, then returns to its slots', async () => {
    await db.query(
      `INSERT INTO cron (name, next_run_at) VALUES ('job', now() - interval '200 minutes')`,
    );
    const due = (await row()).nextRunAt.getTime();
    const handler = sinon.stub().resolves();
    await boot(handler);
    const after = await finished('success');
    await ticks();
    expect(handler.callCount).to.equal(1);
    expect(after.nextRunAt.getTime() - due).to.equal(240 * MINUTE);
  });

  it('obeys the switch without a restart', async () => {
    await db.query(`INSERT INTO cron (name, is_enabled) VALUES ('job', false)`);
    const handler = sinon.stub().resolves();
    await boot(handler);
    await ticks();
    expect(handler.callCount).to.equal(0);
    await db.query('UPDATE cron SET is_enabled = true');
    await finished('success');
    expect(handler.callCount).to.equal(1);
  });

  it('records a failure and tries again at the next slot', async () => {
    const handler = sinon.stub().rejects(new Error('boom'));
    await boot(handler);
    const failed = await finished('failed');
    expect(failed.nextRunAt.getTime()).to.be.above(Date.now());
    handler.resolves();
    await db.query('UPDATE cron SET next_run_at = now()');
    await finished('success');
    expect(handler.callCount).to.equal(2);
  });

  it('follows a shorter interval from the code', async () => {
    const handler = sinon.stub().resolves();
    const daily = await boot(handler, { everyMinutes: 24 * 60 });
    await finished('success');
    await daily.stop();
    await boot(handler, { everyMinutes: 10 });
    expect((await row()).nextRunAt.getTime()).to.be.below(Date.now() + 11 * MINUTE);
  });

  it('holds a new daily cron until its time, and follows a changed time', async () => {
    const handler = sinon.stub().resolves();
    const inHours = (hours: number) => {
      const at = new Date(Date.now() + hours * 60 * MINUTE);
      at.setUTCSeconds(0, 0);
      return { at, schedule: { dailyAt: at.toISOString().slice(11, 16), timezone: 'UTC' } };
    };
    const early = inHours(3);
    const first = await boot(handler, early.schedule);
    expect((await row()).nextRunAt).to.deep.equal(early.at);
    await first.stop();
    const late = inHours(5);
    await boot(handler, late.schedule);
    await ticks();
    expect((await row()).nextRunAt).to.deep.equal(late.at);
    expect(handler.callCount).to.equal(0);

    await db.query(`UPDATE cron SET next_run_at = now() - interval '2 hours'`);
    const after = await finished('success');
    expect(after.nextRunAt).to.deep.equal(late.at);
    expect(handler.callCount).to.equal(1);
  });

  it('waits for the run in progress when it stops', async () => {
    let done = false;
    const cron = await boot(async () => {
      await new Promise((resolve) => setTimeout(resolve, 100));
      done = true;
    });
    await finished('running');
    await cron.stop();
    expect(done).to.equal(true);
    expect((await row()).lastStatus).to.equal('success');
  });
});
