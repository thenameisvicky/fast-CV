import { expect } from 'chai';
import { startTestApp, type TestApp } from '../../seed/app';

describe('bootstrap app', () => {
  let t: TestApp;
  before(async () => {
    t = await startTestApp();
  });
  after(() => t.close());

  it('serves GET /_health', async () => {
    const res = await t.request('GET', '/_health');
    expect(res.status).to.equal(200);
    expect(res.body).to.deep.equal({ status: 'ok' });
    expect(res.headers.get('x-request-id')).to.be.a('string');
  });

  it('returns the error shape for an unknown route', async () => {
    const res = await t.request('GET', '/nope');
    expect(res.status).to.equal(404);
    expect(res.body.error.code).to.equal('not_found');
  });
});
