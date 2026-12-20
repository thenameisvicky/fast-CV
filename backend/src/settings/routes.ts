import type { Router } from '../infrastructure/bootstrap/router';
import { responseHandler } from '../infrastructure/http/responseHandler';
import type { Logger } from '../infrastructure/logger/logger';
import { isAuthenticated } from '../infrastructure/middleware';
import { UPLOAD_BODY_LIMIT } from '../infrastructure/middleware/constants';
import { SettingsController } from './controller';
import type { SettingsService } from './service';
import { SettingsValidator } from './validator';

export function settingsRoutes(router: Router, service: SettingsService, logger: Logger): void {
  const c = new SettingsController(service, logger);
  const v = new SettingsValidator();

  router.handleProtected(
    'GET /api/v1/settings',
    responseHandler(isAuthenticated, c.getSettings, v.none),
  );
  router.handleProtected(
    'PUT /api/v1/settings',
    responseHandler(isAuthenticated, c.saveSettings, v.settings),
  );
  router.handleProtected(
    'GET /api/v1/resumes',
    responseHandler(isAuthenticated, c.listResumes, v.none),
  );
  router.handleProtected(
    'POST /api/v1/resumes',
    responseHandler(isAuthenticated, c.createResume, v.resume),
  );
  router.handleProtected(
    'POST /api/v1/resumes/import',
    responseHandler(isAuthenticated, c.importResume, v.importPdf),
    { bodyLimit: UPLOAD_BODY_LIMIT },
  );
  router.handleProtected(
    'GET /api/v1/resumes/:id',
    responseHandler(isAuthenticated, c.getResume, v.resumeById),
  );
  router.handleProtected(
    'PUT /api/v1/resumes/:id',
    responseHandler(isAuthenticated, c.updateResume, v.updateResume),
  );
  router.handleProtected(
    'DELETE /api/v1/resumes/:id',
    responseHandler(isAuthenticated, c.deleteResume, v.resumeById),
  );
}
