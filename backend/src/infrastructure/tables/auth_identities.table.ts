/** The Google or GitHub account a user signs in with. */
export interface AuthIdentityTable {
  id: string;
  userId: string;
  provider: 'google' | 'github';
  providerSubject: string;
  /** false means soft deleted */
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}
