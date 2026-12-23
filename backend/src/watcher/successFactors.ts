import { setTimeout as sleep } from 'node:timers/promises';
import { z } from 'zod';
import { FETCH_TIMEOUT_MS, MAX_PAGES, PAGE_DELAY_MS } from './constants';
import type { FoundJob, JobFetcher } from './types';

/** What the jobs endpoint returns. Anything else is an error, so a site change shows up loudly. */
const response = z.object({
  jobSearchResult: z
    .array(
      z.object({
        response: z.object({
          id: z.string(),
          unifiedStandardTitle: z.string(),
          urlTitle: z.string(),
          unifiedStandardStart: z.string().optional(),
          sfstd_jobLocation_obj: z.array(z.string()).optional(),
        }),
      }),
    )
    .optional(), // a page past the end has only totalJobs
});

/** `12/20/26` is month/day/year with a two-digit year. */
function postedOn(value: string | undefined): string | null {
  const match = value?.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2})$/);
  if (!match) return null;
  const [, month, day, year] = match;
  return `20${year}-${month!.padStart(2, '0')}-${day!.padStart(2, '0')}`;
}

/**
 * Careers sites built on SAP SuccessFactors (Wipro, for one). The page a user watches looks
 * like `https://careers.wipro.com/go/India/9649255/`: the number is the category whose jobs
 * the site's own search lists, newest first, through a JSON endpoint.
 */
export function successFactorsFetcher(
  fetchImpl: typeof fetch = fetch,
  pageDelayMs = PAGE_DELAY_MS,
): JobFetcher {
  return async (careersUrl, since) => {
    const page = new URL(careersUrl);
    // The server calls whatever host a user gave, so only https. The API that creates
    // watchers must also refuse private and internal addresses.
    if (page.protocol !== 'https:') throw new Error('careers page must be an https URL');
    const categoryId = Number(page.pathname.match(/^\/go\/[^/]+\/(\d+)\/?$/)?.[1]);
    if (!categoryId) {
      throw new Error('unsupported careers page, expected https://<site>/go/<name>/<id>/');
    }
    const sinceDay = since.toISOString().slice(0, 10);

    const jobs = new Map<string, FoundJob>();
    for (let pageNumber = 0; pageNumber < MAX_PAGES; pageNumber++) {
      if (pageNumber > 0) await sleep(pageDelayMs);
      const res = await fetchImpl(`${page.origin}/services/recruiting/v1/jobs`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          locale: 'en_US',
          pageNumber,
          sortBy: 'date',
          keywords: '',
          location: '',
          facetFilters: {},
          brand: '',
          skills: [],
          categoryId,
          alertId: '',
          rcmCandidateId: '',
        }),
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      });
      if (!res.ok) throw new Error(`jobs request failed: HTTP ${res.status}`);
      const rows = response.parse(await res.json()).jobSearchResult ?? [];
      if (rows.length === 0) break;

      let last: string | null = null;
      for (const { response: job } of rows) {
        last = postedOn(job.unifiedStandardStart);
        jobs.set(job.id, {
          externalId: job.id,
          title: job.unifiedStandardTitle,
          location: (job.sfstd_jobLocation_obj ?? []).join(', '),
          url: `${page.origin}/job/${job.urlTitle.replaceAll('&amp;', '&')}/${job.id}-en_US`,
          postedOn: last,
        });
      }
      // Newest first: once a page ends before the window, the rest is older still.
      if (last !== null && last < sinceDay) break;
    }
    return [...jobs.values()];
  };
}
