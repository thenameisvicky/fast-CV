import type { Express } from 'express';
import { writeSuccess } from '../infrastructure/http/responseHandler';
import type { Dependencies } from './dependencies';

export function registerRoutes(app: Express, _deps: Dependencies): void {
  app.get('/_health', (_req, res) => writeSuccess(res, 200, { status: 'ok' }));
}
