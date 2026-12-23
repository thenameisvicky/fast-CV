import { oneOf } from '../infrastructure/storage/helper';
import type { Database } from '../infrastructure/storage/types';
import type { WatcherTable } from '../infrastructure/tables';
import type { FoundJob } from './types';

/** `YYYY-MM-DD` as the Date the DATE column round-trips: midnight on the server's clock. */
const toDate = (day: string | null): Date | null => {
  if (!day) return null;
  const [year, month, date] = day.split('-').map(Number);
  return new Date(year!, month! - 1, date!);
};

export class WatcherRepository {
  constructor(private readonly db: Database) {}

  activeWatchers(): Promise<WatcherTable[]> {
    return this.db.find('watchers', { status: 'active' }, { orderBy: [['createdAt', 'asc']] });
  }

  /**
   * Saves the jobs not seen before for this watcher and marks it as checked, in one transaction.
   * Returns the external ids of the jobs that were new.
   */
  saveCheck(watcherId: string, jobs: FoundJob[]): Promise<Set<string>> {
    return this.db.transaction(async (tx) => {
      // Deleted rows count as seen: the unique key still covers them.
      const known = jobs.length
        ? await tx.find(
            'job_postings',
            { watcherId, externalId: oneOf(jobs.map((job) => job.externalId)) },
            { includeDeleted: true },
          )
        : [];
      const seen = new Set(known.map((posting) => posting.externalId));
      const fresh = jobs.filter((job) => !seen.has(job.externalId));
      for (const job of fresh) {
        await tx.create('job_postings', {
          watcherId,
          externalId: job.externalId,
          title: job.title,
          location: job.location,
          url: job.url,
          postedOn: toDate(job.postedOn),
        });
      }
      await tx.update('watchers', { lastCheckedAt: new Date() }, { id: watcherId });
      return new Set(fresh.map((job) => job.externalId));
    });
  }
}
