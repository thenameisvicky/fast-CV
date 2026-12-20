import type { SubscriptionTable } from '../tables';

export interface Principal {
  id: string;
  email: string;
  plan: SubscriptionTable['plan'];
  billingPeriod: SubscriptionTable['billingPeriod'];
  status: SubscriptionTable['status'];
  periodEnd: Date | null;
  flags: Record<string, boolean>;
}

export type PrincipalLookup = (userId: string) => Promise<Principal | null>;

declare global {
  namespace Express {
    interface Request {
      user?: Principal;
      requestId?: string;
    }
  }
}
