export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly fields: Record<string, string> = {},
    readonly retryAfter: number | null = null,
    readonly requestId: string | null = null,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/** What the user reads for each way a request can fail. Server faults are never quoted. */
export function describeError(error: unknown): string {
  if (!(error instanceof ApiError)) {
    return error instanceof Error ? error.message : 'Something went wrong.';
  }
  const ref = error.requestId ? ` (request ${error.requestId})` : '';
  if (error.status === 0) return 'Cannot reach JumpJob. Check your connection.';
  if (error.status === 401 && error.code !== 'invalid_credentials') return 'Sign in to continue.';
  if (error.status === 402) return `${error.message}. Top up, or use your own key or a local model.`;
  if (error.status === 429) {
    const wait = error.retryAfter ? `in ${error.retryAfter} seconds` : 'later';
    return `Too many requests. Try again ${wait}.`;
  }
  if (error.status === 503) return `${error.message}. Use your own key or a local model for now.`;
  if (error.status >= 500 && error.code !== 'model_error') {
    return `Something went wrong on our side${ref}.`;
  }
  const fields = Object.values(error.fields);
  return fields.length ? fields.join('. ') : `${error.message}${ref}`;
}
