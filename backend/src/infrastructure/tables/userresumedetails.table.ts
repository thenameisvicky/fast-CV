/** The resumes a user uploaded, and the templates. */
export interface UserResumeTable {
  id: string;
  /** null for seeded templates */
  userId: string | null;
  name: string;
  content: Record<string, unknown>;
  /** false means soft deleted */
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}
