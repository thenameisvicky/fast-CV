import { randomUUID } from 'node:crypto';
import cluster from 'node:cluster';
import { rateLimit, ipKeyGenerator, type Options } from 'express-rate-limit';
import { ClusterMemoryStoreWorker } from '@express-rate-limit/cluster-memory-store';
import { jwtVerify } from 'jose';
import type { Request, RequestHandler } from 'express';
import type { Logger } from '../logger/logger';
import { writeError } from '../http/responseHandler';
import {
  CLOCK_SKEW_SECONDS,
  DEFAULT_AUDIENCE,
  DEFAULT_ISSUER,
  PRINCIPAL_CACHE_MS,
  RATE_LIMITS,
} from './constants';
import type { Principal, PrincipalLookup } from './types';

export const requestContext: RequestHandler = (req, res, next) => {
  for (const name of Object.keys(req.headers)) {
    if (name.startsWith('x-user-') || name === 'x-plan') delete req.headers[name];
  }
  req.requestId = randomUUID();
  res.setHeader('x-request-id', req.requestId);
  next();
};

export function requestLogger(logger: Logger): RequestHandler {
  return (req, _res, next) => {
    logger.info({ remoteAddr: req.ip, method: req.method, path: req.path }, 'request');
    next();
  };
}

/** Entries are exact origins, or a scheme followed by `*` such as `chrome-extension://*`. */
export function cors(allowedOrigins: string[]): RequestHandler {
  return (req, res, next) => {
    const origin = req.headers.origin;
    res.setHeader('Vary', 'Origin');
    const allowed =
      origin !== undefined &&
      allowedOrigins.some((entry) =>
        entry.endsWith('://*') ? origin.startsWith(entry.slice(0, -1)) : origin === entry,
      );
    if (allowed) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'authorization,content-type');
      res.setHeader('Access-Control-Expose-Headers', 'retry-after,x-request-id');
    }
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  };
}

export function newRateLimiter(
  rule: (typeof RATE_LIMITS)[keyof typeof RATE_LIMITS],
  by: 'ip' | 'user',
): RequestHandler {
  const options: Partial<Options> = {
    windowMs: rule.windowMs,
    limit: rule.limit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    identifier: rule.prefix,
    keyGenerator: (req: Request) => (by === 'user' ? req.user!.id : ipKeyGenerator(req.ip ?? '')),
    handler: (_req, res) => {
      writeError(res, 429, 'rate_limited', 'too many requests');
    },
    // A forwarded header while TRUSTED_PROXY_HOPS is 0 is expected from untrusted clients.
    validate: { xForwardedForHeader: false, trustProxy: false },
  };
  // Under throng the counters live in the primary, so all workers share them.
  if (cluster.isWorker) options.store = new ClusterMemoryStoreWorker({ prefix: rule.prefix });
  return rateLimit(options);
}

export class AuthMiddleware {
  private readonly cache = new Map<string, { principal: Principal; expires: number }>();

  constructor(
    private readonly jwtSecret: Uint8Array,
    private readonly lookup: PrincipalLookup,
    private readonly logger: Logger,
  ) {}

  protect: RequestHandler = async (req, res, next) => {
    const token = req.headers.authorization?.match(/^Bearer (\S+)$/)?.[1];
    if (!token) {
      writeError(res, 401, 'unauthorized', 'authentication required');
      return;
    }
    let userId: string;
    try {
      const { payload } = await jwtVerify(token, this.jwtSecret, {
        algorithms: ['HS256'],
        issuer: DEFAULT_ISSUER,
        audience: DEFAULT_AUDIENCE,
        clockTolerance: CLOCK_SKEW_SECONDS,
        requiredClaims: ['sub', 'iat', 'exp'],
      });
      userId = payload.sub!;
    } catch (err) {
      this.logger.warn({ err }, '[INTERNAL][MIDDLEWARE][AUTH] token rejected');
      writeError(res, 401, 'unauthorized', 'authentication required');
      return;
    }

    let entry = this.cache.get(userId);
    if (!entry || entry.expires < Date.now()) {
      const principal = await this.lookup(userId);
      if (!principal) {
        this.cache.delete(userId);
        writeError(res, 401, 'unauthorized', 'authentication required');
        return;
      }
      entry = { principal, expires: Date.now() + PRINCIPAL_CACHE_MS };
      this.cache.set(userId, entry);
    }
    req.user = entry.principal;
    next();
  };
}
