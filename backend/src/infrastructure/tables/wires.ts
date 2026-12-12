import type { BaseTable } from './base';

export interface WireTable extends BaseTable {
  userId: string;
  resumeId: string | null;
  result: Record<string, unknown>;
}
