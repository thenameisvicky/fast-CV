import { expect } from 'chai';
import { checkSchedule, nextRun } from '../../../infrastructure/cron/helper';

describe('cron schedule', () => {
  const daily = (dailyAt: string, timezone: string, now: string) =>
    nextRun({ dailyAt, timezone }, new Date(now), new Date(now)).toISOString();

  it('finds 9 AM in India today, or tomorrow once it has passed', () => {
    expect(daily('09:00', 'Asia/Kolkata', '2026-12-20T03:29:59.500Z')).to.equal(
      '2026-12-20T03:30:00.000Z',
    );
    expect(daily('09:00', 'Asia/Kolkata', '2026-12-20T03:30:00.000Z')).to.equal(
      '2026-12-21T03:30:00.000Z',
    );
    expect(daily('09:00', 'Asia/Kolkata', '2026-12-31T20:00:00.000Z')).to.equal(
      '2027-01-01T03:30:00.000Z',
    );
  });

  it('stays at 9 AM when the clocks change', () => {
    expect(daily('09:00', 'America/New_York', '2026-03-07T15:00:00.000Z')).to.equal(
      '2026-03-08T13:00:00.000Z',
    );
    expect(daily('09:00', 'America/New_York', '2026-10-31T15:00:00.000Z')).to.equal(
      '2026-11-01T14:00:00.000Z',
    );
  });

  it('refuses a schedule that could never run', () => {
    const check = (dailyAt: string, timezone: string) => () =>
      checkSchedule('job', { dailyAt, timezone });
    expect(check('9 AM', 'UTC')).to.throw('dailyAt must look like 09:00');
    expect(check('24:00', 'UTC')).to.throw('dailyAt must look like 09:00');
    expect(check('09:00', 'India')).to.throw('unknown timezone India');
    expect(() => checkSchedule('job', { everyMinutes: 0 })).to.throw('above 0');
  });
});
