export interface SubscriptionTable {
  id: string;
  userId: string;
  plan: 'free' | 'go' | 'pro';
  billingPeriod: 'monthly' | 'quarterly' | 'yearly';
  status: 'active' | 'past_due' | 'canceled';
  currentPeriodEnd: Date | null;
  providerCustomerId: string | null;
  planNotice: 'ending_soon' | 'ended' | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}
