import type { Request } from 'express';

export class BillingValidator {
  /** The route takes no input. */
  summary = (_req: Request): void => undefined;
}
