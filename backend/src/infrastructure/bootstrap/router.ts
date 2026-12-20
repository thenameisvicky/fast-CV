import express, { type Express, type RequestHandler } from 'express';
import type { AuthMiddleware } from '../middleware/middleware';
import { DEFAULT_BODY_LIMIT } from '../middleware/constants';

type Verb = 'get' | 'post' | 'put' | 'delete';

export interface RouteOptions {
  limits?: RequestHandler[];
  bodyLimit?: string;
}

export class Router {
  constructor(
    private readonly app: Express,
    private readonly authMiddleware: AuthMiddleware,
    private readonly userLimit: RequestHandler,
  ) {}

  handlePublic(pattern: string, handler: RequestHandler, options: RouteOptions = {}): void {
    const [method, path] = pattern.split(' ');
    const verb = method!.toLowerCase() as Verb;
    const parser = express.json({ limit: options.bodyLimit ?? DEFAULT_BODY_LIMIT });
    this.app[verb](path!, ...(options.limits ?? []), parser, handler);
  }

  handleProtected(pattern: string, handler: RequestHandler, options: RouteOptions = {}): void {
    const [method, path] = pattern.split(' ');
    const verb = method!.toLowerCase() as Verb;
    const parser = express.json({ limit: options.bodyLimit ?? DEFAULT_BODY_LIMIT });
    const { protect } = this.authMiddleware;
    this.app[verb](path!, protect, this.userLimit, ...(options.limits ?? []), parser, handler);
  }
}
