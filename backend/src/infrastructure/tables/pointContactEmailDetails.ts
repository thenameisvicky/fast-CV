import type { BaseTable } from './base';

export interface PointContactEmailDetailTable extends BaseTable {
  wireId: string;
  resumeId: string | null;
  contact: string | null;
  jobUrl: string | null;
}
