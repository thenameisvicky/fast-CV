import { expect } from 'chai';
import { startTestApp, type TestApp } from '../seed/app';
import { makePaid, signUp, type TestUser } from '../seed/users';

describe('billing controller', () => {
  let t: TestApp;
  let user: TestUser;
  beforeEach(async () => {
    t = await startTestApp();
    user = await signUp(t);
  });
  afterEach(() => t.close());

  const page = (auth = user.auth) => t.request('GET', '/api/v1/billing/plans', undefined, auth);
  const currentPlan = (html: string) =>
    /<h2>(\w+)<\/h2>\s*<span class="badge">Current/.exec(html)?.[1];

  it('shows the plans page with the plan the user is on', async () => {
    const free = await page();
    expect(free.status).to.equal(200);
    expect(free.headers.get('content-type')).to.contain('text/html');
    expect(free.headers.get('cache-control')).to.equal('no-store');
    expect(free.body).to.contain('₹99').and.contain('₹5,999').and.contain('Watch 10 pages');
    expect(free.body).to.not.contain('{{');
    expect(currentPlan(free.body)).to.equal('Free');

    const go = await signUp(t, 'go@example.com');
    await makePaid(t, go.id, 'go');
    expect(currentPlan((await page(go.auth)).body)).to.equal('Go');
  });

  it('shows the plans page only to a signed-in user', async () => {
    expect((await t.request('GET', '/api/v1/billing/plans')).status).to.equal(401);
    const token = user.auth.authorization!.replace('Bearer ', '');
    const inLink = await t.request('GET', `/api/v1/billing/plans?ticket=${token}`);
    expect(inLink.status).to.equal(401);
  });
});
