/**
 * How far back a check reads, counted from the last check (or from now, for the first one).
 * Posting dates have day precision and jobs within a day come in no fixed order, so the
 * check reads every job back to this window instead of stopping at the first known one.
 * The extra day covers a site that dates its jobs in another time zone.
 */
export const LOOKBACK_DAYS = 1;

/** Safety cap on pages read from one careers site in one check. */
export const MAX_PAGES = 40;

/** Pause between two requests to the same site. */
export const PAGE_DELAY_MS = 500;

export const FETCH_TIMEOUT_MS = 15_000;
