import type { Router } from '../infrastructure/bootstrap/router';
import { responseHandler } from '../infrastructure/http/responseHandler';
import type { Logger } from '../infrastructure/logger/logger';
import { isAuthenticated } from '../infrastructure/middleware';
import { BillingController } from './controller';
import type { BillingService } from './service';
import { BillingValidator } from './validator';

export function billingRoutes(router: Router, service: BillingService, logger: Logger): void {
  const controller = new BillingController(service, logger);
  const validator = new BillingValidator();

  router.handleProtected(
    'GET /api/v1/billing',
    responseHandler(isAuthenticated, controller.summary, validator.none),
  );
  router.handleProtected(
    'GET /api/v1/billing/plans',
    responseHandler(isAuthenticated, controller.plansPage, validator.none),
  );
}
