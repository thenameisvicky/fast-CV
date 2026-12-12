import express, { type Express, type RequestHandler } from 'express';
import type { AuthMiddleware } from '../infrastructure/middleware/middleware';
import { DEFAULT_BODY_LIMIT } from '../infrastructure/middleware/constants';

export interface RouteOptions {
  /** Runs before the body is parsed and after authentication: per-route rate limits. */
  limits?: RequestHandler[];
  bodyLimit?: string;
}

/** Patterns look like the reference's: `'POST /api/v1/auth/login'`. */
export class Router {
  constructor(
    private readonly app: Express,
    private readonly authMiddleware: AuthMiddleware,
    private readonly userLimit: RequestHandler,
  ) {}

  handlePublic(pattern: string, handler: RequestHandler, options: RouteOptions = {}): void {
    this.handle(pattern, options.limits ?? [], handler, options);
  }

  handleProtected(pattern: string, handler: RequestHandler, options: RouteOptions = {}): void {
    const before = [this.authMiddleware.protect, this.userLimit, ...(options.limits ?? [])];
    this.handle(pattern, before, handler, options);
  }

  private handle(
    pattern: string,
    before: RequestHandler[],
    handler: RequestHandler,
    options: RouteOptions,
  ): void {
    const [method, path] = pattern.split(' ');
    const verb = method!.toLowerCase() as 'get' | 'post' | 'put' | 'delete';
    const parser = express.json({ limit: options.bodyLimit ?? DEFAULT_BODY_LIMIT });
    this.app[verb](path!, ...before, parser, handler);
  }
}
