import type { Request } from 'express';

export class BillingValidator {
  none = (_req: Request): void => undefined;
}
