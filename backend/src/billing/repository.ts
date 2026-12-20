import type { Postgres } from '../infrastructure/storage/postgres';
import type {
  CreditGrantTable,
  SubscriptionTable,
  UsageEventTable,
} from '../infrastructure/tables';
import { TRIAL_BUDGET_LOCK } from './constants';
import type {
  GrantOptions,
  GrantReason,
  Reservation,
  TrialOutcome,
  Usage,
  UsageSummary,
} from './types';

const LIVE_GRANT =
  'is_active AND credits_remaining > 0 AND (expires_at IS NULL OR expires_at > now())';

export class BillingRepository {
  constructor(private readonly db: Postgres) {}

  async findSubscription(userId: string): Promise<SubscriptionTable | undefined> {
    const rows = await this.db.find<SubscriptionTable>('subscriptions', 'user_id = $1', [userId]);
    return rows[0];
  }

  async creditsLeft(userId: string): Promise<number> {
    const rows = await this.db.query<{ total: string }>(
      `SELECT coalesce(sum(credits_remaining), 0) AS total FROM credit_grants
       WHERE user_id = $1 AND ${LIVE_GRANT}`,
      [userId],
    );
    return Number(rows[0]!.total);
  }

  async hasGrant(userId: string, reason: GrantReason): Promise<boolean> {
    const rows = await this.db.find('credit_grants', 'user_id = $1 AND reason = $2', [
      userId,
      reason,
    ]);
    return rows.length > 0;
  }

  async insertGrant(
    userId: string,
    credits: number,
    reason: GrantReason,
    options: GrantOptions,
  ): Promise<boolean> {
    const rows = await this.db.query(
      `INSERT INTO credit_grants (user_id, credits, credits_remaining, reason, expires_at, dedupe_key)
       VALUES ($1, $2, $2, $3, $4, $5) ON CONFLICT (dedupe_key) DO NOTHING RETURNING id`,
      [userId, credits, reason, options.expiresAt ?? null, options.dedupeKey ?? null],
    );
    return rows.length > 0;
  }

  insertTrialGrant(userId: string, credits: number, dailyLimit: number): Promise<TrialOutcome> {
    return this.db.transaction(async (tx) => {
      await tx.query('SELECT pg_advisory_xact_lock($1)', [TRIAL_BUDGET_LOCK]);
      const key = `trial:${userId}`;
      const existing = await tx.query('SELECT id FROM credit_grants WHERE dedupe_key = $1', [key]);
      if (existing.length) return 'already_granted';
      const today = await tx.query<{ n: string }>(
        `SELECT count(*) AS n FROM credit_grants
         WHERE reason = 'trial' AND created_at >= date_trunc('day', now())`,
      );
      if (Number(today[0]!.n) >= dailyLimit) return 'budget_exhausted';
      await tx.create('credit_grants', {
        userId,
        credits,
        creditsRemaining: credits,
        reason: 'trial',
        dedupeKey: key,
      });
      return 'granted';
    });
  }

  reserve(userId: string, model: string, credits: number): Promise<Reservation | null> {
    return this.db.transaction(async (tx) => {
      const grants = await tx.query<CreditGrantTable>(
        `SELECT * FROM credit_grants WHERE user_id = $1 AND ${LIVE_GRANT}
         ORDER BY expires_at ASC NULLS LAST, created_at ASC FOR UPDATE`,
        [userId],
      );
      if (grants.reduce((sum, g) => sum + g.creditsRemaining, 0) < credits) return null;

      const takes: Reservation['takes'] = [];
      let needed = credits;
      for (const grant of grants) {
        if (needed === 0) break;
        const take = Math.min(needed, grant.creditsRemaining);
        await tx.update(
          'credit_grants',
          { creditsRemaining: grant.creditsRemaining - take },
          'id = $1',
          [grant.id],
        );
        takes.push({ grantId: grant.id, credits: take });
        needed -= take;
      }
      const event = await tx.create<UsageEventTable>('usage_events', {
        userId,
        model,
        creditsSpent: credits,
      });
      return { usageId: event.id, wireId: event.wireId, takes };
    });
  }

  async settle(usageId: string, usage: Usage): Promise<void> {
    await this.db.update('usage_events', { ...usage }, 'id = $1', [usageId]);
  }

  refund(reservation: Reservation): Promise<void> {
    return this.db.transaction(async (tx) => {
      for (const take of reservation.takes) {
        await tx.query(
          `UPDATE credit_grants SET credits_remaining = credits_remaining + $2, updated_at = now()
           WHERE id = $1`,
          [take.grantId, take.credits],
        );
      }
      await tx.delete('usage_events', 'id = $1', [reservation.usageId]);
    });
  }

  async costSince(since: Date, userId?: string): Promise<number> {
    const rows = await this.db.query<{ total: string }>(
      `SELECT coalesce(sum(cost_usd), 0) AS total FROM usage_events
       WHERE created_at >= $1 AND ($2::uuid IS NULL OR user_id = $2)`,
      [since, userId ?? null],
    );
    return Number(rows[0]!.total);
  }

  recentUsage(userId: string): Promise<UsageSummary[]> {
    return this.db.query<UsageSummary>(
      `SELECT id, model, credits_spent, created_at FROM usage_events
       WHERE user_id = $1 AND is_active ORDER BY created_at DESC LIMIT 50`,
      [userId],
    );
  }
}
