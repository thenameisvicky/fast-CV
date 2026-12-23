import { expect } from 'chai';
import { startTestApp } from '../seed/app';
import { until } from '../seed/wire';

describe('cron registry', () => {
  it('runs the crons when the server starts and they are due', async () => {
    let t = await startTestApp();
    await t.app.deps.db.query('DELETE FROM cron');
    await t.close();

    t = await startTestApp();
    const rows = await until(
      () => t.app.deps.db.find('cron', {}),
      (r) => r.length === 2 && r.every((row) => row.lastStatus === 'success'),
    );
    await t.close();
    expect(rows.map((r) => r.name).sort()).to.deep.equal(['plan_reminder', 'website_watcher']);
    expect(t.logs.join('')).to.contain('[INTERNAL][CRON][PLAN_REMINDER] plans checked');
    expect(t.logs.join('')).to.contain('[INTERNAL][CRON][WEBSITE_WATCHER] watchers checked');
  });
});
