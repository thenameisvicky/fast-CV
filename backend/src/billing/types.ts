import type { Principal } from '../infrastructure/middleware/types';
import type { BillingPeriod, PlanKey } from './constants';

export type Subscription = Pick<Principal, 'plan' | 'billingPeriod' | 'status' | 'periodEnd'>;

export type GrantReason = 'monthly' | 'trial' | 'topup' | 'referral' | 'manual';

export interface GrantOptions {
  expiresAt?: Date | null;
  dedupeKey?: string;
}

export type TrialOutcome = 'granted' | 'already_granted' | 'budget_exhausted';

export interface CreditsSummary {
  creditsLeft: number;
  resetsOn: Date | null;
}

export interface Reservation {
  usageId: string;
  wireId: string;
  takes: { grantId: string; credits: number }[];
}

export interface Usage {
  inputTokens: number;
  outputTokens: number;
  costUsd: number;
}

export interface UsageSummary {
  id: string;
  model: string;
  creditsSpent: number;
  createdAt: Date;
}

export interface BillingResponse {
  plan: PlanKey;
  billing_period: BillingPeriod;
  status: string;
  is_paid: boolean;
  period_end: Date | null;
  credits_left: number;
  resets_on: Date | null;
  usage: { id: string; model: string; credits_spent: number; created_at: Date }[];
}
