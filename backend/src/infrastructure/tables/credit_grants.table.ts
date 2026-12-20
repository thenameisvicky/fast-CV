/** Credits given to a user: the monthly ones, the trial, top-ups. */
export interface CreditGrantTable {
  id: string;
  userId: string;
  credits: number;
  creditsRemaining: number;
  reason: 'monthly' | 'trial' | 'topup' | 'referral' | 'manual';
  expiresAt: Date | null;
  dedupeKey: string | null;
  /** false means soft deleted */
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}
