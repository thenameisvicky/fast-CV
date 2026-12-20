/** One resume crafted for one job. The job tracker shows these rows. */
export interface WireTable {
  id: string;
  userId: string;
  resumeId: string | null;
  result: Record<string, unknown>;
  status: string;
  /** false means soft deleted */
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}
