/** One row per account. */
export interface UserDetailsTable {
  id: string;
  email: string | null;
  passwordHash: string | null;
  emailVerified: boolean;
  displayName: string | null;
  /** false means soft deleted */
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}
