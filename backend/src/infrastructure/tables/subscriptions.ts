import type { BaseTable } from './base';

export interface SubscriptionTable extends BaseTable {
  userId: string;
  plan: 'free' | 'managed';
  status: 'active' | 'past_due' | 'canceled';
  currentPeriodEnd: Date | null;
  providerCustomerId: string | null;
}
