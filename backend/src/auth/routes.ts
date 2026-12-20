import type { Router } from '../infrastructure/bootstrap/router';
import { responseHandler } from '../infrastructure/http/responseHandler';
import type { Logger } from '../infrastructure/logger/logger';
import { isAuthenticated } from '../infrastructure/middleware';
import { RATE_LIMITS } from '../infrastructure/middleware/constants';
import { newRateLimiter } from '../infrastructure/middleware/middleware';
import { AuthController } from './controller';
import type { AuthService } from './service';
import { AuthValidator } from './validator';

export function authRoutes(
  router: Router,
  service: AuthService,
  logger: Logger,
  secureCookies: boolean,
): void {
  const controller = new AuthController(service, logger, secureCookies);
  const validator = new AuthValidator();
  const limits = [newRateLimiter(RATE_LIMITS.auth, 'ip')];
  const sessionLimits = [newRateLimiter(RATE_LIMITS.session, 'ip')];

  router.handlePublic(
    'POST /api/v1/auth/signup',
    responseHandler(null, controller.signup, validator.signup),
    { limits },
  );
  router.handlePublic(
    'POST /api/v1/auth/login',
    responseHandler(null, controller.login, validator.login),
    { limits },
  );
  router.handlePublic(
    'POST /api/v1/auth/sso',
    responseHandler(null, controller.sso, validator.sso),
    { limits },
  );
  router.handlePublic(
    'POST /api/v1/auth/refresh',
    responseHandler(null, controller.refresh, validator.refresh),
    { limits: sessionLimits },
  );
  router.handlePublic(
    'POST /api/v1/auth/logout',
    responseHandler(null, controller.logout, validator.refresh),
    { limits: sessionLimits },
  );
  router.handlePublic(
    'GET /api/v1/auth/providers',
    responseHandler(null, controller.providers, validator.none),
  );
  router.handleProtected(
    'GET /api/v1/me',
    responseHandler(isAuthenticated, controller.me, validator.none),
  );
}
