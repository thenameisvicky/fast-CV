import { expect } from 'chai';
import { startTestApp } from '../seed/app';
import { until } from '../seed/wire';

describe('cron registry', () => {
  it('runs the plan reminder when the server starts and it is due', async () => {
    let t = await startTestApp();
    await t.app.deps.db.query('DELETE FROM cron');
    await t.close();

    t = await startTestApp();
    const rows = await until(
      () => t.app.deps.db.find('cron', {}),
      (r) => r[0]?.lastStatus === 'success',
    );
    await t.close();
    expect(rows.map((r) => r.name)).to.deep.equal(['plan_reminder']);
    expect(t.logs.join('')).to.contain('[INTERNAL][CRON][PLAN_REMINDER] plans checked');
  });
});
