import { expect } from 'chai';
import { startTestApp, type TestApp } from '../seed/app';
import { makePaid, signUp } from '../seed/users';

describe('billing service', () => {
  let t: TestApp;
  // A fresh app per test: rate limit counters and the principal cache start empty.
  beforeEach(async () => {
    t = await startTestApp();
  });
  afterEach(() => t.close());

  const billing = (auth: Record<string, string>) =>
    t.request('GET', '/api/v1/billing', undefined, auth);

  it('gives go 100 and pro 500 credits a month', async () => {
    const go = await signUp(t, 'go@example.com');
    await makePaid(t, go.id, 'go');
    const pro = await signUp(t, 'pro@example.com');
    await makePaid(t, pro.id, 'pro');

    const goBody = (await billing(go.auth)).body;
    expect(goBody).to.include({ plan: 'go', billing_period: 'monthly', is_paid: true });
    expect(goBody.credits_left).to.equal(100);
    expect((await billing(pro.auth)).body.credits_left).to.equal(500);
  });

  it('grants a yearly plan its credits monthly, resetting before the period ends', async () => {
    const user = await signUp(t);
    await makePaid(t, user.id, 'go', 'yearly');
    await t.app.deps.db.query(
      `UPDATE subscriptions SET current_period_end = now() + interval '200 days' WHERE user_id = $1`,
      [user.id],
    );

    const body = (await billing(user.auth)).body;
    expect(body.credits_left).to.equal(100);
    const resets = new Date(body.resets_on).getTime();
    expect(resets).to.be.above(Date.now());
    expect(resets).to.be.below(Date.now() + 32 * 24 * 3600 * 1000);
    expect(resets).to.be.below(new Date(body.period_end).getTime());
  });
});
