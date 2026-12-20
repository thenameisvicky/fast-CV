import { allOf, gt, hasValue, lte, not } from '../infrastructure/storage/helper';
import type { Database } from '../infrastructure/storage/types';

const PAID = { plan: not('free' as const), status: 'active' as const };

export class CronRepository {
  constructor(private readonly db: Database) {}

  async markEnded(now: Date): Promise<number> {
    const plans = await this.db.update(
      'subscriptions',
      { planNotice: 'ended' },
      { ...PAID, currentPeriodEnd: lte(now), planNotice: not('ended') },
    );
    return plans.length;
  }

  async markEndingSoon(now: Date, soon: Date): Promise<number> {
    const plans = await this.db.update(
      'subscriptions',
      { planNotice: 'ending_soon' },
      { ...PAID, currentPeriodEnd: allOf(gt(now), lte(soon)), planNotice: not('ending_soon') },
    );
    return plans.length;
  }

  async clearNotices(soon: Date): Promise<number> {
    const plans = await this.db.update('subscriptions', { planNotice: null }, [
      { planNotice: hasValue, plan: 'free' },
      { planNotice: hasValue, status: not('active') },
      { planNotice: hasValue, currentPeriodEnd: null },
      { planNotice: hasValue, currentPeriodEnd: gt(soon) },
    ]);
    return plans.length;
  }
}
