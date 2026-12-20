import type { Express } from 'express';
import { authRoutes } from '../../auth/routes';
import { billingRoutes } from '../../billing/routes';
import { settingsRoutes } from '../../settings/routes';
import { resumeRoutes } from '../../resume/routes';
import { writeSuccess } from '../http/responseHandler';
import type { Dependencies } from './dependencies';
import { Router } from './router';
import type { Config } from './types';

export function registerRoutes(app: Express, deps: Dependencies, config: Config): void {
  const router = new Router(app, deps.authMiddleware, deps.userLimit);
  app.get('/_health', (_req, res) => writeSuccess(res, 200, { status: 'ok' }));
  authRoutes(router, deps.authService, deps.logger, config.env !== 'local');
  billingRoutes(router, deps.billingService, deps.logger);
  settingsRoutes(router, deps.settingsService, deps.logger);
  resumeRoutes(router, deps.resumeService, deps.logger);
}
