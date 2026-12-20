export const DEFAULT_TOKEN_TTL_SECONDS = 15 * 60;
export const DEFAULT_ISSUER = 'jumpjob';
export const DEFAULT_AUDIENCE = 'jumpjob-backend';
export const CLOCK_SKEW_SECONDS = 30;
export const PRINCIPAL_CACHE_MS = 60 * 1000;

export const DEFAULT_BODY_LIMIT = '1mb';
export const UPLOAD_BODY_LIMIT = '10mb';

const MINUTE = 60 * 1000;

export const RATE_LIMITS = {
  auth: { prefix: 'rl-auth:', windowMs: MINUTE, limit: 10 },
  session: { prefix: 'rl-session:', windowMs: MINUTE, limit: 60 },
  user: { prefix: 'rl-user:', windowMs: MINUTE, limit: 60 },
  wireMinute: { prefix: 'rl-wire-m:', windowMs: MINUTE, limit: 5 },
  wireDay: { prefix: 'rl-wire-d:', windowMs: 24 * 60 * MINUTE, limit: 20 },
} as const;
