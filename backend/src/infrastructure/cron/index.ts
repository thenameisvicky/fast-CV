import type { Logger } from '../logger/logger';
import { gt, lte } from '../storage/helper';
import type { Database } from '../storage/types';
import { TICK_MS } from './constants';
import { checkSchedule, nextRun } from './helper';
import type { CronFunc, CronJob, Schedule } from './types';

export class Cron {
  private readonly jobs: CronJob[] = [];
  private readonly running = new Map<string, Promise<void>>();
  private timer?: NodeJS.Timeout;

  constructor(
    private readonly db: Database,
    private readonly logger: Logger,
    private readonly tickMs = TICK_MS,
  ) {}

  register(name: string, schedule: Schedule, handler: CronFunc): void {
    checkSchedule(name, schedule);
    this.jobs.push({ name, schedule, handler });
  }

  async start(): Promise<void> {
    for (const { name, schedule } of this.jobs) {
      const now = new Date();
      const next = nextRun(schedule, now, now);
      const isDaily = 'dailyAt' in schedule;
      await this.db.createIfAbsent('cron', { name, nextRunAt: isDaily ? next : now }, 'name');
      await this.db.update(
        'cron',
        { nextRunAt: next },
        { name, nextRunAt: gt(isDaily ? now : next) },
      );
    }
    this.tick();
    this.timer = setInterval(this.tick, this.tickMs);
  }

  async stop(): Promise<void> {
    clearInterval(this.timer);
    await Promise.all(this.running.values());
  }

  private readonly tick = (): void => {
    for (const job of this.jobs) {
      if (this.running.has(job.name)) continue;
      const run = this.run(job)
        .catch((err) => {
          this.logger.error({ err, cron: job.name }, '[INTERNAL][CRON][TICK] bookkeeping failed');
        })
        .finally(() => this.running.delete(job.name));
      this.running.set(job.name, run);
    }
  };

  private async run(job: CronJob): Promise<void> {
    if (!(await this.claim(job))) return;
    const startedAt = Date.now();
    let status: 'success' | 'failed' = 'success';
    try {
      await job.handler();
    } catch (err) {
      status = 'failed';
      this.logger.error({ err, cron: job.name }, '[INTERNAL][CRON][RUN] failed');
    }
    await this.db.update(
      'cron',
      { lastStatus: status, lastFinishedAt: new Date() },
      { name: job.name },
    );
    this.logger.info(
      { cron: job.name, status, durationMs: Date.now() - startedAt },
      '[INTERNAL][CRON][RUN] finished',
    );
  }

  private async claim({ name, schedule }: CronJob): Promise<boolean> {
    const now = new Date();
    const due = { name, isEnabled: true, nextRunAt: lte(now) };
    const row = await this.db.findOne('cron', due);
    if (!row) return false;
    const claimed = await this.db.update(
      'cron',
      {
        nextRunAt: nextRun(schedule, row.nextRunAt, now),
        lastStatus: 'running',
        lastStartedAt: now,
      },
      due,
    );
    return claimed.length > 0;
  }
}
