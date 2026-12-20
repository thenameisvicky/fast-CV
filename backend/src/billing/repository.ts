import { gt, gte, increment } from '../infrastructure/storage/helper';
import type { Database, Filter } from '../infrastructure/storage/types';
import type { SubscriptionTable, UsageEventTable } from '../infrastructure/tables';
import { TRIAL_BUDGET_LOCK } from './constants';
import type { GrantOptions, GrantReason, Reservation, TrialOutcome, Usage } from './types';

const liveGrants = (userId: string): Filter<'credit_grants'>[] => [
  { userId, creditsRemaining: gt(0), expiresAt: null },
  { userId, creditsRemaining: gt(0), expiresAt: gt(new Date()) },
];

export class BillingRepository {
  constructor(private readonly db: Database) {}

  async findSubscription(userId: string): Promise<SubscriptionTable | undefined> {
    return this.db.findOne('subscriptions', { userId });
  }

  creditsLeft(userId: string): Promise<number> {
    return this.db.sum('credit_grants', 'creditsRemaining', liveGrants(userId));
  }

  async hasGrant(userId: string, reason: GrantReason): Promise<boolean> {
    return (await this.db.count('credit_grants', { userId, reason })) > 0;
  }

  async insertGrant(
    userId: string,
    credits: number,
    reason: GrantReason,
    options: GrantOptions,
  ): Promise<boolean> {
    const grant = await this.db.createIfAbsent(
      'credit_grants',
      {
        userId,
        credits,
        creditsRemaining: credits,
        reason,
        expiresAt: options.expiresAt ?? null,
        dedupeKey: options.dedupeKey ?? null,
      },
      'dedupeKey',
    );
    return grant !== undefined;
  }

  insertTrialGrant(userId: string, credits: number, dailyLimit: number): Promise<TrialOutcome> {
    return this.db.transaction(async (tx) => {
      await tx.lock(TRIAL_BUDGET_LOCK);
      const dedupeKey = `trial:${userId}`;
      const all = { includeDeleted: true };
      if (await tx.findOne('credit_grants', { dedupeKey }, all)) return 'already_granted';
      const startOfDay = new Date();
      startOfDay.setUTCHours(0, 0, 0, 0);
      const today = { reason: 'trial' as const, createdAt: gte(startOfDay) };
      if ((await tx.count('credit_grants', today, all)) >= dailyLimit) return 'budget_exhausted';
      await tx.create('credit_grants', {
        userId,
        credits,
        creditsRemaining: credits,
        reason: 'trial',
        dedupeKey,
      });
      return 'granted';
    });
  }

  reserve(userId: string, model: string, credits: number): Promise<Reservation | null> {
    return this.db.transaction(async (tx) => {
      const grants = await tx.find('credit_grants', liveGrants(userId), {
        orderBy: [
          ['expiresAt', 'asc'],
          ['createdAt', 'asc'],
        ],
        forUpdate: true,
      });
      if (grants.reduce((sum, g) => sum + g.creditsRemaining, 0) < credits) return null;

      const takes: Reservation['takes'] = [];
      let needed = credits;
      for (const grant of grants) {
        if (needed === 0) break;
        const take = Math.min(needed, grant.creditsRemaining);
        await tx.update(
          'credit_grants',
          { creditsRemaining: grant.creditsRemaining - take },
          { id: grant.id },
        );
        takes.push({ grantId: grant.id, credits: take });
        needed -= take;
      }
      const event = await tx.create('usage_events', {
        userId,
        model,
        creditsSpent: credits,
      });
      return { usageId: event.id, wireId: event.wireId, takes };
    });
  }

  async settle(usageId: string, usage: Usage): Promise<void> {
    await this.db.update(
      'usage_events',
      { ...usage, costUsd: String(usage.costUsd) },
      { id: usageId },
    );
  }

  refund(reservation: Reservation): Promise<void> {
    return this.db.transaction(async (tx) => {
      for (const take of reservation.takes) {
        await tx.update(
          'credit_grants',
          { creditsRemaining: increment(take.credits) },
          { id: take.grantId },
        );
      }
      await tx.delete('usage_events', { id: reservation.usageId });
    });
  }

  costSince(since: Date, userId?: string): Promise<number> {
    const where = { createdAt: gte(since), ...(userId && { userId }) };
    return this.db.sum('usage_events', 'costUsd', where, { includeDeleted: true });
  }

  recentUsage(userId: string): Promise<UsageEventTable[]> {
    return this.db.find(
      'usage_events',
      { userId },
      { orderBy: [['createdAt', 'desc']], limit: 50 },
    );
  }
}
