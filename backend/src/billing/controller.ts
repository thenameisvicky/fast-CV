import type { Request, Response } from 'express';
import { writeFailure, writeSuccess } from '../infrastructure/http/responseHandler';
import type { Logger } from '../infrastructure/logger/logger';
import { PLANS_PAGE_HEADERS } from './constants';
import type { BillingService } from './service';
import type { BillingResponse } from './types';

export class BillingController {
  constructor(
    private readonly service: BillingService,
    private readonly logger: Logger,
  ) {}

  summary = async (req: Request, res: Response): Promise<void> => {
    const user = req.user!;
    try {
      const credits = await this.service.creditsSummary(user.id, user);
      const usage = await this.service.recentUsage(user.id);
      const body: BillingResponse = {
        plan: user.plan,
        billing_period: user.billingPeriod,
        status: user.status,
        is_paid: this.service.isPaid(user),
        period_end: user.periodEnd,
        credits_left: credits.creditsLeft,
        resets_on: credits.resetsOn,
        usage: usage.map((u) => ({
          id: u.id,
          model: u.model,
          credits_spent: u.creditsSpent,
          created_at: u.createdAt,
        })),
      };
      writeSuccess(res, 200, body);
    } catch (err) {
      this.logger.error({ err, userId: user.id }, '[INTERNAL][BILLING][SUMMARY] failed');
      writeFailure(res, err);
    }
  };

  plansPage = async (req: Request, res: Response): Promise<void> => {
    const user = req.user!;
    try {
      const html = this.service.plansPage(user);
      res.status(200).set(PLANS_PAGE_HEADERS).type('html').send(html);
    } catch (err) {
      this.logger.error({ err, userId: user.id }, '[INTERNAL][BILLING][PLANS] failed');
      writeFailure(res, err);
    }
  };
}
