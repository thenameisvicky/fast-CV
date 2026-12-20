import { expect } from 'chai';
import { startTestApp, type TestApp } from '../seed/app';
import { makePaid, signUp } from '../seed/users';

describe('cron service', () => {
  let t: TestApp;
  beforeEach(async () => {
    t = await startTestApp();
  });
  afterEach(() => t.close());

  const set = (userId: string, sql: string) =>
    t.app.deps.db.query(`UPDATE subscriptions SET ${sql} WHERE user_id = $1`, [userId]);
  const notice = async (userId: string) => {
    const rows = await t.app.deps.db.query<{ planNotice: string | null }>(
      'SELECT plan_notice FROM subscriptions WHERE user_id = $1',
      [userId],
    );
    return rows[0]!.planNotice;
  };

  it('follows a plan from far away to ending, ended and renewed', async () => {
    const user = await signUp(t);
    await makePaid(t, user.id);
    const remind = () => t.app.deps.cronService.remindPlans();

    expect(await remind()).to.deep.equal({ endingSoon: 0, ended: 0, cleared: 0 });
    expect(await notice(user.id)).to.equal(null);

    await set(user.id, `current_period_end = now() + interval '6 days'`);
    expect(await remind()).to.deep.equal({ endingSoon: 1, ended: 0, cleared: 0 });
    expect(await remind()).to.deep.equal({ endingSoon: 0, ended: 0, cleared: 0 });
    expect(await notice(user.id)).to.equal('ending_soon');

    await set(user.id, `current_period_end = now() - interval '1 minute'`);
    expect(await remind()).to.deep.equal({ endingSoon: 0, ended: 1, cleared: 0 });

    await set(user.id, `current_period_end = now() + interval '30 days'`);
    expect(await remind()).to.deep.equal({ endingSoon: 0, ended: 0, cleared: 1 });
    expect(await notice(user.id)).to.equal(null);
  });

  it('says nothing to free and canceled plans', async () => {
    const free = await signUp(t, 'free@example.com');
    await makePaid(t, free.id);
    await set(free.id, `plan = 'free', current_period_end = now()`);
    const canceled = await signUp(t, 'canceled@example.com');
    await makePaid(t, canceled.id);
    await set(canceled.id, `status = 'canceled', current_period_end = now()`);
    await t.app.deps.cronService.remindPlans();
    expect(await notice(free.id)).to.equal(null);
    expect(await notice(canceled.id)).to.equal(null);
  });
});
