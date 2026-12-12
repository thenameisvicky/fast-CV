import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import express, { type ErrorRequestHandler, type Express } from 'express';
import { AppError } from '../infrastructure/http/types';
import { writeError, writeFailure } from '../infrastructure/http/responseHandler';
import { cors, requestContext, requestLogger } from '../infrastructure/middleware/middleware';
import { loadConfig } from './config';
import { loadDeps, type Dependencies, type Overrides } from './dependencies';
import { registerRoutes } from './routes';
import type { Config } from './types';

export class Application {
  private server?: Server;

  constructor(
    readonly express: Express,
    readonly config: Config,
    readonly deps: Dependencies,
  ) {}

  /** Starts the HTTP server and the queue consumers. Port 0 picks a free port. */
  async start(port = this.config.port): Promise<number> {
    await this.deps.wireService.startConsumers();
    await new Promise<void>((resolve, reject) => {
      this.server = this.express.listen(port, (err) => (err ? reject(err) : resolve()));
    });
    const actual = (this.server!.address() as AddressInfo).port;
    this.deps.logger.info({ port: actual }, '[INTERNAL][BOOTSTRAP][START] application running');
    return actual;
  }

  async close(): Promise<void> {
    if (this.server) {
      await new Promise((resolve) => this.server!.close(resolve));
      this.server = undefined;
    }
    await this.deps.queue.close();
    await this.deps.db.close();
  }
}

/** `overrides` replaces external services only (tests stub model and sign-in providers). */
export async function createApplication(overrides: Overrides = {}): Promise<Application> {
  const config = loadConfig();
  const deps = await loadDeps(config, overrides);

  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', config.trustedProxyHops);
  app.use(requestContext, requestLogger(deps.logger), cors(config.allowedOrigins));
  registerRoutes(app, deps);

  app.use((_req, res) => writeError(res, 404, 'not_found', 'not found'));
  const lastResort: ErrorRequestHandler = (err, req, res, _next) => {
    const context = { err, requestId: req.requestId, path: req.path };
    if (err?.type?.startsWith('entity.') || err?.status === 413) {
      deps.logger.warn(context, '[INTERNAL][BOOTSTRAP][ERROR] invalid request body');
      writeError(res, 400, 'validation_error', 'invalid request body');
      return;
    }
    if (err instanceof AppError) deps.logger.warn(context, '[INTERNAL][BOOTSTRAP][ERROR] rejected');
    else deps.logger.error(context, '[INTERNAL][BOOTSTRAP][ERROR] unhandled error');
    writeFailure(res, err);
  };
  app.use(lastResort);

  return new Application(app, config, deps);
}
