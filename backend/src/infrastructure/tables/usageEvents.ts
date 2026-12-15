import type { BaseTable } from './base';

export interface UsageEventTable extends BaseTable {
  userId: string;
  wireId: string;
  model: string;
  inputTokens: number;
  outputTokens: number;
  /** numeric column; pg returns it as a string */
  costUsd: string;
  creditsSpent: number;
}
