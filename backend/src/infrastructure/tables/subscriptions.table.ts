/** The plan a user is on. */
export interface SubscriptionTable {
  id: string;
  userId: string;
  plan: 'free' | 'go' | 'pro';
  billingPeriod: 'monthly' | 'quarterly' | 'yearly';
  status: 'active' | 'past_due' | 'canceled';
  currentPeriodEnd: Date | null;
  providerCustomerId: string | null;
  /** false means soft deleted */
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}
