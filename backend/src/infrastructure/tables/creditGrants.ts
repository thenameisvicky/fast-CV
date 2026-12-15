import type { BaseTable } from './base';

export interface CreditGrantTable extends BaseTable {
  userId: string;
  credits: number;
  creditsRemaining: number;
  reason: 'monthly' | 'trial' | 'topup' | 'referral' | 'manual';
  expiresAt: Date | null;
  dedupeKey: string | null;
}
