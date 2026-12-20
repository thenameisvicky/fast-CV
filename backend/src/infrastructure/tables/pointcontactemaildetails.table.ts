/** The job link and contact a wire was made for. */
export interface PointContactEmailDetailTable {
  id: string;
  wireId: string;
  resumeId: string | null;
  contact: string | null;
  jobUrl: string | null;
  /** false means soft deleted */
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}
