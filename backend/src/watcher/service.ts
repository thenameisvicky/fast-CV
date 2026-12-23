import type { Logger } from '../infrastructure/logger/logger';
import type { WatcherTable } from '../infrastructure/tables';
import { LOOKBACK_DAYS } from './constants';
import type { WatcherRepository } from './repository';
import type { FoundJob, JobFetcher, NewJobs } from './types';

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Checks every active watcher: reads its careers page, compares the jobs with the ones saved
 * before and saves the new ones. The cron wrapper makes sure only one worker runs this at a time.
 *
 * The first check of a watcher only records the jobs that are open (the baseline), so the
 * user is not told about every job already on the page.
 */
export class WatcherService {
  constructor(
    private readonly repository: WatcherRepository,
    private readonly fetchJobs: JobFetcher,
    private readonly logger: Logger,
  ) {}

  /** The watchers that had new jobs. One page failing is logged and does not stop the others. */
  async checkAll(): Promise<{ checked: number; found: NewJobs[] }> {
    const watchers = await this.repository.activeWatchers();
    const found: NewJobs[] = [];
    for (const watcher of watchers) {
      try {
        const jobs = await this.check(watcher);
        if (jobs.length > 0) {
          found.push({
            watcherId: watcher.id,
            watcherName: watcher.name,
            userId: watcher.userId,
            jobs,
          });
        }
      } catch (err) {
        this.logger.error({ err, watcherId: watcher.id }, '[INTERNAL][WATCHER][CHECK] failed');
      }
    }
    return { checked: watchers.length, found };
  }

  /** The jobs on the page that were not seen before. They are saved before this returns. */
  private async check(watcher: WatcherTable): Promise<FoundJob[]> {
    const since = new Date(
      (watcher.lastCheckedAt ?? new Date()).getTime() - LOOKBACK_DAYS * DAY_MS,
    );
    const jobs = await this.fetchJobs(watcher.careersUrl, since);
    const saved = await this.repository.saveCheck(watcher.id, jobs);
    if (watcher.lastCheckedAt === null) return []; // the baseline
    return jobs.filter((job) => saved.has(job.externalId));
  }
}
