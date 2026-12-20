export type CronFunc = () => Promise<void>;

export type Schedule = { everyMinutes: number } | { dailyAt: string; timezone: string };

export interface CronJob {
  name: string;
  schedule: Schedule;
  handler: CronFunc;
}
