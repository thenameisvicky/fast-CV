import { ApiError, createApi, describeError } from '@jumpjob/shared';
import { API_URL } from '@/config';
import { session } from './session';

export const api = createApi({
  baseUrl: `${API_URL}/api/v1`,
  session,
  credentials: 'omit',
  onSignedOut: () => void session.clear(),
});

/** The shared wording, without the advice that only fits a computer. */
export function message(error: unknown): string {
  return describeError(error)
    .replace(' or a local model', '')
    .replace('Top up, or', 'Or');
}

export const fieldErrors = (error: unknown): Record<string, string> =>
  error instanceof ApiError ? error.fields : {};

/** Out of credits, too many requests or Managed paused: the states with their own next step. */
export const isBlocked = (error: unknown) =>
  error instanceof ApiError && [402, 429, 503].includes(error.status);
