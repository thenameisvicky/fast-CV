/** Features switched on for one user. */
export interface FeatureFlagTable {
  id: string;
  userId: string;
  key: string;
  enabled: boolean;
  /** false means soft deleted */
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}
