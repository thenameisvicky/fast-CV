import type { BaseTable } from './base';

export interface UserResumeTable extends BaseTable {
  /** null for seeded templates */
  userId: string | null;
  name: string;
  content: Record<string, unknown>;
}
