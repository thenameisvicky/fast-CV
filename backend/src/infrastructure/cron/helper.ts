import type { Schedule } from './types';

const MINUTE_MS = 60_000;

function localClock(at: Date, timezone: string): Date {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: timezone,
    hourCycle: 'h23',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric',
  }).formatToParts(at);
  const part = (type: string) => Number(parts.find((p) => p.type === type)!.value);
  return new Date(
    Date.UTC(
      part('year'),
      part('month') - 1,
      part('day'),
      part('hour'),
      part('minute'),
      part('second'),
    ),
  );
}

function fromLocal(local: number, timezone: string): Date {
  const offset = (at: number) =>
    localClock(new Date(at), timezone).getTime() - Math.floor(at / 1000) * 1000;
  return new Date(local - offset(local - offset(local)));
}

function nextDaily(dailyAt: string, timezone: string, now: Date): Date {
  const [hours, minutes] = dailyAt.split(':').map(Number);
  const today = localClock(now, timezone);
  for (let day = 0; ; day++) {
    const local = Date.UTC(
      today.getUTCFullYear(),
      today.getUTCMonth(),
      today.getUTCDate() + day,
      hours,
      minutes,
    );
    const at = fromLocal(local, timezone);
    if (at > now) return at;
  }
}

export function nextRun(schedule: Schedule, last: Date, now: Date): Date {
  if ('dailyAt' in schedule) return nextDaily(schedule.dailyAt, schedule.timezone, now);
  const step = schedule.everyMinutes * MINUTE_MS;
  const steps = Math.floor((now.getTime() - last.getTime()) / step) + 1;
  return new Date(last.getTime() + steps * step);
}

export function checkSchedule(name: string, schedule: Schedule): void {
  if ('everyMinutes' in schedule) {
    if (schedule.everyMinutes > 0) return;
    throw new Error(`cron ${name}: everyMinutes must be above 0`);
  }
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(schedule.dailyAt)) {
    throw new Error(`cron ${name}: dailyAt must look like 09:00`);
  }
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: schedule.timezone });
  } catch {
    throw new Error(`cron ${name}: unknown timezone ${schedule.timezone}`);
  }
}
