import type { ViewData } from '../library/view.lib';
import {
  PERIOD_MONTHS,
  PERIODS,
  PLAN_LIMITS,
  PLANS,
  REFUND,
  TOP_UP,
  TRIAL_CREDITS,
  type PlanKey,
} from './constants';

const rupees = (n: number) => `₹${n.toLocaleString('en-IN')}`;

const every = (minutes: number) =>
  minutes < 60 ? `${minutes} minutes` : `${minutes / 60} hour${minutes === 60 ? '' : 's'}`;

export function planFeatures({ key, prices, support }: (typeof PLANS)[number]): string[] {
  const limits = PLAN_LIMITS[key];
  return [
    limits.monthlyCredits
      ? `Managed AI, ${limits.monthlyCredits} credits a month`
      : 'Your own API key or a local model',
    key === 'free'
      ? `${TRIAL_CREDITS} managed trial credits, once`
      : 'Own key and local models too',
    `${limits.resumeVersions} saved resume versions`,
    limits.trackedJobs === null ? 'Unlimited job tracker' : `Track ${limits.trackedJobs} jobs`,
    ...(limits.coverLetters && limits.gapFixer ? ['Cover letters and gap fixer'] : []),
    `Watch ${limits.watchPages} pages, every ${every(limits.watchEveryMinutes)}`,
    limits.whatsappMessages
      ? `Alerts in the extension, by email and WhatsApp (${limits.whatsappMessages} a month, digest)`
      : 'Alerts in the extension and by email',
    ...(limits.autoApplies ? [`Auto-apply, opt-in, up to ${limits.autoApplies} a month`] : []),
    ...(limits.followUpsPerDay
      ? [`Follow-up emails you approve, up to ${limits.followUpsPerDay} a day`]
      : []),
    ...(prices ? [`Top up ${TOP_UP.credits} credits for ${rupees(TOP_UP.priceInr)}`] : []),
    support,
  ];
}

function planPrices(prices: (typeof PLANS)[number]['prices']): ViewData[] {
  return PERIODS.map(({ id, billed }) => {
    if (!prices) return { period: id, perMonth: rupees(0), detail: 'Free forever' };
    const total = prices[id];
    const months = PERIOD_MONTHS[id];
    const save = Math.round((1 - total / (prices.monthly * months)) * 100);
    return {
      period: id,
      perMonth: rupees(Math.round(total / months)),
      detail: months === 1 ? billed : `${rupees(total)} ${billed} · save ${save}%`,
    };
  });
}

export function plansView(current: PlanKey): ViewData {
  return {
    plans: PLANS.map((plan) => ({
      name: plan.name,
      prices: planPrices(plan.prices),
      features: planFeatures(plan),
      current: plan.key === current,
      buyable: plan.key !== current && plan.prices !== null,
    })),
    refundDays: REFUND.days,
    refundCredits: REFUND.underCredits,
  };
}
