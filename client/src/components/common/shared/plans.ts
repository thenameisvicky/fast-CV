/**
 * The one plans config for the dashboard and the extension. The server enforces its own copy of
 * the limits in backend/src/billing/constants.ts; keep the two in step.
 *
 * Credits and every limit are PER MONTH on every billing period. Credits are granted monthly: a
 * quarterly or yearly subscriber gets the month's credits at the start of each month. Unused
 * credits do not roll over.
 */

// TODO(intl): prices are in rupees for India only. Add other currencies before selling abroad.

export type PlanKey = 'free' | 'go' | 'pro';
export type BillingPeriod = 'monthly' | 'quarterly' | 'yearly';

export const PERIODS: { id: BillingPeriod; label: string; billed: string }[] = [
  { id: 'monthly', label: 'Monthly', billed: 'billed monthly' },
  { id: 'quarterly', label: 'Quarterly', billed: 'billed every 3 months' },
  { id: 'yearly', label: 'Yearly', billed: 'billed yearly' },
];

export const PERIOD_MONTHS: Record<BillingPeriod, number> = { monthly: 1, quarterly: 3, yearly: 12 };

export interface PlanLimits {
  credits: number;
  versions: number;
  /** null means unlimited */
  tracker: number | null;
  coverAndGaps: boolean;
  watchPages: number;
  watchEvery: string;
  whatsapp: number;
  autoApply: number;
  followUpsPerDay: number;
}

export interface Plan {
  key: PlanKey;
  name: string;
  /** Total charged per period, in rupees. null for Free. */
  prices: Record<BillingPeriod, number> | null;
  limits: PlanLimits;
  support: string;
}

export const PLANS: Plan[] = [
  {
    key: 'free',
    name: 'Free',
    prices: null,
    limits: {
      credits: 0,
      versions: 3,
      tracker: 25,
      coverAndGaps: false,
      watchPages: 10,
      watchEvery: '3 hours',
      whatsapp: 0,
      autoApply: 0,
      followUpsPerDay: 0,
    },
    support: 'Community support',
  },
  {
    key: 'go',
    name: 'Go',
    prices: { monthly: 99, quarterly: 267, yearly: 949 },
    limits: {
      credits: 100,
      versions: 10,
      tracker: null,
      coverAndGaps: true,
      watchPages: 25,
      watchEvery: '30 minutes',
      whatsapp: 0,
      autoApply: 0,
      followUpsPerDay: 0,
    },
    support: 'Email support',
  },
  {
    key: 'pro',
    name: 'Pro',
    prices: { monthly: 599, quarterly: 1699, yearly: 5999 },
    limits: {
      credits: 500,
      versions: 20,
      tracker: null,
      coverAndGaps: true,
      watchPages: 100,
      watchEvery: '15 minutes',
      whatsapp: 100,
      autoApply: 100,
      followUpsPerDay: 30,
    },
    support: 'Priority email support',
  },
];

/** Managed credits a verified free account gets once. */
export const TRIAL_CREDITS = 10;
/** Top-ups are for Go and Pro. */
export const TOP_UP = { price: 49, credits: 50 };
export const REFUND = { days: 7, underCredits: 10 };

export const TAX_NOTE = 'Prices include all taxes where applicable; cancel any time.';
export const REFUND_NOTE = `Yearly and quarterly plans: full refund within ${REFUND.days} days if you used fewer than ${REFUND.underCredits} credits. After that, no refunds; you keep access until the period ends.`;

/** The server called Go 'managed' before; anything unknown is Free. */
export function toPlanKey(value: string | null | undefined): PlanKey {
  if (value === 'managed') return 'go';
  return value === 'go' || value === 'pro' ? value : 'free';
}

export function planOf(key: PlanKey): Plan {
  return PLANS.find((p) => p.key === key)!;
}

export const rupees = (n: number) => `₹${n.toLocaleString('en-IN')}`;

/** What a period costs, per month, and what it saves against paying monthly. Never hardcoded. */
export function quote(plan: Plan, period: BillingPeriod) {
  if (!plan.prices) return { total: 0, perMonth: 0, save: 0 };
  const total = plan.prices[period];
  const full = plan.prices.monthly * PERIOD_MONTHS[period];
  return {
    total,
    perMonth: Math.round(total / PERIOD_MONTHS[period]),
    save: period === 'monthly' ? 0 : Math.round((1 - total / full) * 100),
  };
}

export function planFeatures(plan: Plan): string[] {
  const l = plan.limits;
  return [
    l.credits ? `Managed AI, ${l.credits} credits a month` : 'Your own API key or a local model',
    plan.key === 'free' ? `${TRIAL_CREDITS} managed trial credits, once` : 'Own key and local models too',
    `${l.versions} saved resume versions`,
    l.tracker === null ? 'Unlimited job tracker' : `Track ${l.tracker} jobs`,
    ...(l.coverAndGaps ? ['Cover letters and gap fixer'] : []),
    `Watch ${l.watchPages} pages, every ${l.watchEvery}`,
    l.whatsapp
      ? `Alerts in the extension, by email and WhatsApp (${l.whatsapp} a month, digest)`
      : 'Alerts in the extension and by email',
    ...(l.autoApply ? [`Auto-apply, opt-in, up to ${l.autoApply} a month`] : []),
    ...(l.followUpsPerDay ? [`Follow-up emails you approve, up to ${l.followUpsPerDay} a day`] : []),
    ...(plan.prices ? [`Top up ${TOP_UP.credits} credits for ${rupees(TOP_UP.price)}`] : []),
    plan.support,
  ];
}
