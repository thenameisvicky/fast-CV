import { PaymentRequiredError, UnavailableError } from '../infrastructure/http/types';
import { renderView } from '../library/view.lib';
import {
  PERIOD_MONTHS,
  PLAN_LIMITS,
  TRIAL_CREDITS,
  TRIAL_EXHAUSTED_MESSAGE,
  type BillingPeriod,
  type PlanLimits,
} from './constants';
import { plansView } from './helper';
import type { BillingRepository } from './repository';
import type {
  CreditsSummary,
  GrantOptions,
  GrantReason,
  Reservation,
  Subscription,
  TrialOutcome,
  Usage,
} from './types';

function addMonths(date: Date, months: number): Date {
  const next = new Date(date);
  next.setUTCMonth(next.getUTCMonth() + months);
  return next;
}

export function periodEndAfter(start: Date, period: BillingPeriod): Date {
  return addMonths(start, PERIOD_MONTHS[period]);
}

export interface BillingLimits {
  dailySpendLimitUsd: number;
  dailyTrialGrantsLimit: number;
}

export class BillingService {
  constructor(
    private readonly repository: BillingRepository,
    private readonly limits: BillingLimits,
  ) {}

  async getSubscription(userId: string): Promise<Subscription> {
    const row = await this.repository.findSubscription(userId);
    return {
      plan: row?.plan ?? 'free',
      billingPeriod: row?.billingPeriod ?? 'monthly',
      status: row?.status ?? 'active',
      periodEnd: row?.currentPeriodEnd ?? null,
    };
  }

  isPaid(user: Subscription): boolean {
    return (
      user.plan !== 'free' &&
      user.status === 'active' &&
      user.periodEnd !== null &&
      user.periodEnd.getTime() > Date.now()
    );
  }

  planLimits(user: Subscription): PlanLimits {
    return PLAN_LIMITS[this.isPaid(user) ? user.plan : 'free'];
  }

  resumeLimit(user: Subscription): number {
    return this.planLimits(user).resumeVersions;
  }

  private monthEnd(user: Subscription): Date {
    const periodEnd = user.periodEnd!;
    const now = Date.now();
    for (let back = PERIOD_MONTHS[user.billingPeriod] - 1; back > 0; back--) {
      const end = addMonths(periodEnd, -back);
      if (end.getTime() > now) return end;
    }
    return periodEnd;
  }

  grantCredits(
    userId: string,
    credits: number,
    reason: GrantReason,
    options: GrantOptions = {},
  ): Promise<boolean> {
    return this.repository.insertGrant(userId, credits, reason, options);
  }

  grantTrial(userId: string): Promise<TrialOutcome> {
    return this.repository.insertTrialGrant(
      userId,
      TRIAL_CREDITS,
      this.limits.dailyTrialGrantsLimit,
    );
  }

  private async ensureMonthlyGrant(userId: string, user: Subscription): Promise<void> {
    if (!this.isPaid(user)) return;
    const monthEnd = this.monthEnd(user);
    await this.grantCredits(userId, this.planLimits(user).monthlyCredits, 'monthly', {
      expiresAt: monthEnd,
      dedupeKey: `monthly:${userId}:${monthEnd.toISOString()}`,
    });
  }

  async creditsSummary(userId: string, user: Subscription): Promise<CreditsSummary> {
    await this.ensureMonthlyGrant(userId, user);
    return {
      creditsLeft: await this.repository.creditsLeft(userId),
      resetsOn: this.isPaid(user) ? this.monthEnd(user) : null,
    };
  }

  async reserve(
    userId: string,
    user: Subscription,
    model: string,
    credits: number,
    mayStartTrial: boolean,
  ): Promise<Reservation> {
    const startOfDay = new Date();
    startOfDay.setUTCHours(0, 0, 0, 0);
    if ((await this.repository.costSince(startOfDay)) >= this.limits.dailySpendLimitUsd) {
      throw new UnavailableError('managed AI is paused for today');
    }

    const paid = this.isPaid(user);
    if (paid) {
      const monthStart = addMonths(this.monthEnd(user), -1);
      const ceiling = this.planLimits(user).monthlyCostCeilingUsd;
      if ((await this.repository.costSince(monthStart, userId)) >= ceiling) {
        throw new PaymentRequiredError('no_credits', 'monthly usage limit reached until reset');
      }
      await this.ensureMonthlyGrant(userId, user);
    } else if (mayStartTrial && !(await this.repository.hasGrant(userId, 'trial'))) {
      if ((await this.grantTrial(userId)) === 'budget_exhausted') {
        throw new PaymentRequiredError('no_credits', TRIAL_EXHAUSTED_MESSAGE);
      }
    }

    const reservation = await this.repository.reserve(userId, model, credits);
    if (reservation) return reservation;
    const everHadCredits = paid || (await this.repository.hasGrant(userId, 'trial'));
    throw everHadCredits
      ? new PaymentRequiredError('no_credits', 'no credits left')
      : new PaymentRequiredError('not_subscribed', 'managed AI needs a subscription');
  }

  settle(reservation: Reservation, usage: Usage): Promise<void> {
    return this.repository.settle(reservation.usageId, usage);
  }

  refund(reservation: Reservation): Promise<void> {
    return this.repository.refund(reservation);
  }

  recentUsage(userId: string) {
    return this.repository.recentUsage(userId);
  }

  plansPage(user: Subscription): string {
    return renderView('plans', plansView(this.isPaid(user) ? user.plan : 'free'));
  }
}
