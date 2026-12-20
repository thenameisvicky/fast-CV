export type PlanKey = 'free' | 'go' | 'pro';
export type BillingPeriod = 'monthly' | 'quarterly' | 'yearly';

export const PERIOD_MONTHS: Record<BillingPeriod, number> = {
  monthly: 1,
  quarterly: 3,
  yearly: 12,
};

export interface PlanLimits {
  monthlyCredits: number;
  resumeVersions: number;
  trackedJobs: number | null;
  coverLetters: boolean;
  gapFixer: boolean;
  watchPages: number;
  watchEveryMinutes: number;
  whatsappMessages: number;
  autoApplies: number;
  followUpsPerDay: number;
  monthlyCostCeilingUsd: number;
}

// TODO(razorpay): map each paid plan and period to its Razorpay plan id, read from env:
// RAZORPAY_PLAN_GO_MONTHLY, RAZORPAY_PLAN_GO_QUARTERLY, RAZORPAY_PLAN_GO_YEARLY,
// RAZORPAY_PLAN_PRO_MONTHLY, RAZORPAY_PLAN_PRO_QUARTERLY, RAZORPAY_PLAN_PRO_YEARLY.
// The webhook then writes plan, billing_period and current_period_end (see periodEndAfter).
export const PLAN_LIMITS: Record<PlanKey, PlanLimits> = {
  free: {
    monthlyCredits: 0,
    resumeVersions: 3,
    trackedJobs: 25,
    coverLetters: false,
    gapFixer: false,
    watchPages: 10,
    watchEveryMinutes: 180,
    whatsappMessages: 0,
    autoApplies: 0,
    followUpsPerDay: 0,
    monthlyCostCeilingUsd: 0,
  },
  go: {
    monthlyCredits: 100,
    resumeVersions: 10,
    trackedJobs: null,
    coverLetters: true,
    gapFixer: true,
    watchPages: 25,
    watchEveryMinutes: 30,
    whatsappMessages: 0,
    autoApplies: 0,
    followUpsPerDay: 0,
    monthlyCostCeilingUsd: 0.25,
  },
  pro: {
    monthlyCredits: 500,
    resumeVersions: 20,
    trackedJobs: null,
    coverLetters: true,
    gapFixer: true,
    watchPages: 100,
    watchEveryMinutes: 15,
    whatsappMessages: 100,
    autoApplies: 100,
    followUpsPerDay: 30,
    monthlyCostCeilingUsd: 1.25,
  },
};

export const TRIAL_CREDITS = 10;
export const TOP_UP = { priceInr: 49, credits: 50 };
export const TRIAL_BUDGET_LOCK = 727002;
export const TRIAL_EXHAUSTED_MESSAGE =
  'trial credits are used up for today, try tomorrow or use your own key';
