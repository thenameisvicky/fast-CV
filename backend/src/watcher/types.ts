/** One job as read from a careers page. */
export interface FoundJob {
  /** The site's own id for the job: what tells a new job from one seen before. */
  externalId: string;
  title: string;
  location: string;
  url: string;
  /** `YYYY-MM-DD`, or null when the site does not say. */
  postedOn: string | null;
}

/**
 * Reads the newest jobs of a careers page, newest first, back to at least `since`.
 * Throws when the page cannot be read; the scheduler then leaves that watcher as it was.
 */
export type JobFetcher = (careersUrl: string, since: Date) => Promise<FoundJob[]>;

/** The result of checking one watcher when it found jobs it had not seen before. */
export interface NewJobs {
  watcherId: string;
  watcherName: string;
  userId: string;
  jobs: FoundJob[];
}
