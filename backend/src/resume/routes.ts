import type { Router } from '../infrastructure/bootstrap/router';
import { responseHandler } from '../infrastructure/http/responseHandler';
import type { Logger } from '../infrastructure/logger/logger';
import { isAuthenticated } from '../infrastructure/middleware';
import { RATE_LIMITS } from '../infrastructure/middleware/constants';
import { newRateLimiter } from '../infrastructure/middleware/middleware';
import { ResumeController } from './controller';
import type { ResumeService } from './service';
import { ResumeValidator } from './validator';

export function resumeRoutes(router: Router, service: ResumeService, logger: Logger): void {
  const c = new ResumeController(service, logger);
  const v = new ResumeValidator();
  // One shared budget for creating wires, whichever mode made them.
  const limits = [
    newRateLimiter(RATE_LIMITS.wireMinute, 'user'),
    newRateLimiter(RATE_LIMITS.wireDay, 'user'),
  ];

  router.handleProtected('GET /api/v1/models', responseHandler(isAuthenticated, c.models, v.none));
  router.handleProtected(
    'POST /api/v1/wire/managed',
    responseHandler(isAuthenticated, c.managed, v.managed),
    {
      limits,
    },
  );
  router.handleProtected(
    'POST /api/v1/wire/save',
    responseHandler(isAuthenticated, c.save, v.save),
    {
      limits,
    },
  );
  router.handleProtected(
    'POST /api/v1/wire/render',
    responseHandler(isAuthenticated, c.render, v.render),
  );
  router.handleProtected('POST /api/v1/wire/pdf', responseHandler(isAuthenticated, c.pdf, v.pdf));
  router.handleProtected('GET /api/v1/wires', responseHandler(isAuthenticated, c.list, v.list));
  router.handleProtected('GET /api/v1/wires/:id', responseHandler(isAuthenticated, c.get, v.byId));
  router.handleProtected(
    'PUT /api/v1/wires/:id',
    responseHandler(isAuthenticated, c.update, v.update),
  );
  router.handleProtected(
    'DELETE /api/v1/wires/:id',
    responseHandler(isAuthenticated, c.delete, v.byId),
  );
  router.handleProtected(
    'GET /api/v1/wires/:id/pdf',
    responseHandler(isAuthenticated, c.pdfById, v.byId),
  );
}
