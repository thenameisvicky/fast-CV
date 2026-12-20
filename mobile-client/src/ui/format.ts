import type { Status } from '@jumpjob/shared';

const day = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
export const date = (iso: string) => day.format(new Date(iso));

/** The usual next step. An offer or a rejection is the end of the line. */
export const NEXT: Partial<Record<Status, Status>> = {
  saved: 'applied',
  applied: 'interview',
  interview: 'offer',
};
