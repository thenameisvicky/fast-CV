import { expect } from 'chai';
import sinon from 'sinon';
import { successFactorsFetcher } from '../../watcher/successFactors';

const URL = 'https://careers.wipro.com/go/India/9649255/';
const SINCE = new Date('2026-12-18T10:00:00Z'); // reads back to 2026-12-18

function job(id: string, start: string, extra: Record<string, unknown> = {}) {
  return {
    response: {
      id,
      unifiedStandardTitle: `Job ${id}`,
      urlTitle: `Job-${id}`,
      unifiedStandardStart: start,
      sfstd_jobLocation_obj: ['Pune', 'Mumbai'],
      ...extra,
    },
  };
}

/** A fake fetch that answers page 0, 1, 2... in turn. */
function pages(...bodies: unknown[]) {
  const stub = sinon.stub();
  bodies.forEach((body, i) =>
    stub.onCall(i).resolves(new Response(JSON.stringify(body), { status: 200 })),
  );
  return stub;
}

describe('successFactorsFetcher', () => {
  it('asks the jobs endpoint of the page for the newest jobs of its category', async () => {
    const fetchStub = pages({ jobSearchResult: [job('1', '12/20/26')] }, { totalJobs: 1 });
    await successFactorsFetcher(fetchStub as unknown as typeof fetch, 0)(URL, SINCE);

    const [url, init] = fetchStub.firstCall.args;
    expect(url).to.equal('https://careers.wipro.com/services/recruiting/v1/jobs');
    expect(init.method).to.equal('POST');
    expect(JSON.parse(init.body)).to.include({
      pageNumber: 0,
      sortBy: 'date',
      categoryId: 9649255,
      locale: 'en_US',
    });
  });

  it('maps a job to id, title, locations, link and posting date', async () => {
    const fetchStub = pages(
      { jobSearchResult: [job('223403', '12/1/26', { urlTitle: 'TECH-&amp;-IMPL-L1' })] },
      { totalJobs: 1 },
    );
    const jobs = await successFactorsFetcher(fetchStub as unknown as typeof fetch, 0)(URL, SINCE);

    expect(jobs).to.deep.equal([
      {
        externalId: '223403',
        title: 'Job 223403',
        location: 'Pune, Mumbai',
        url: 'https://careers.wipro.com/job/TECH-&-IMPL-L1/223403-en_US',
        postedOn: '2026-12-01',
      },
    ]);
  });

  it('stops after the page that reaches back past the window', async () => {
    const fetchStub = pages(
      { jobSearchResult: [job('1', '12/20/26'), job('2', '12/17/26')] }, // 12/17 is before 12/18
      { jobSearchResult: [job('3', '12/10/26')] },
    );
    const jobs = await successFactorsFetcher(fetchStub as unknown as typeof fetch, 0)(URL, SINCE);

    expect(fetchStub.callCount).to.equal(1);
    expect(jobs.map((j) => j.externalId)).to.deep.equal(['1', '2']);
  });

  it('keeps reading while the jobs are inside the window, and stops on an empty page', async () => {
    const fetchStub = pages(
      { jobSearchResult: [job('1', '12/20/26'), job('2', '12/20/26')] },
      { jobSearchResult: [job('3', '12/19/26')] },
      { totalJobs: 3 }, // past the end: no jobSearchResult at all
    );
    const jobs = await successFactorsFetcher(fetchStub as unknown as typeof fetch, 0)(URL, SINCE);

    expect(fetchStub.callCount).to.equal(3);
    expect(JSON.parse(fetchStub.secondCall.args[1].body).pageNumber).to.equal(1);
    expect(jobs.map((j) => j.externalId)).to.deep.equal(['1', '2', '3']);
  });

  it('lists a job once when two pages both contain it', async () => {
    const fetchStub = pages(
      { jobSearchResult: [job('1', '12/20/26'), job('2', '12/20/26')] },
      { jobSearchResult: [job('2', '12/20/26'), job('3', '12/20/26')] },
      { totalJobs: 3 },
    );
    const jobs = await successFactorsFetcher(fetchStub as unknown as typeof fetch, 0)(URL, SINCE);
    expect(jobs.map((j) => j.externalId)).to.deep.equal(['1', '2', '3']);
  });

  it('fails when the site answers with an error', async () => {
    const fetchStub = sinon.stub().resolves(new Response('nope', { status: 503 }));
    const run = successFactorsFetcher(fetchStub as unknown as typeof fetch, 0)(URL, SINCE);
    let error: Error | undefined;
    await run.catch((e) => (error = e));
    expect(error?.message).to.contain('HTTP 503');
  });

  it('fails when the answer is not the shape it expects', async () => {
    const fetchStub = pages({ jobSearchResult: [{ response: { id: 5 } }] });
    let error: Error | undefined;
    await successFactorsFetcher(fetchStub as unknown as typeof fetch, 0)(URL, SINCE).catch(
      (e) => (error = e),
    );
    expect(error).to.be.instanceOf(Error);
  });

  it('refuses a page it does not know how to read, without calling the network', async () => {
    const fetchStub = sinon.stub();
    const fetcher = successFactorsFetcher(fetchStub as unknown as typeof fetch, 0);
    const errors: string[] = [];
    for (const bad of [
      'https://careers.example.com/jobs',
      'http://careers.wipro.com/go/India/9649255/',
      'not a url',
    ]) {
      await fetcher(bad, SINCE).catch((e: Error) => errors.push(e.message));
    }
    expect(errors).to.have.length(3);
    expect(fetchStub.called).to.equal(false);
  });
});
