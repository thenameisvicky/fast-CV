/** One managed AI run: what it cost us and what it cost the user. */
export interface UsageEventTable {
  id: string;
  userId: string;
  wireId: string;
  model: string;
  inputTokens: number;
  outputTokens: number;
  /** numeric column; pg returns it as a string */
  costUsd: string;
  creditsSpent: number;
  /** false means soft deleted */
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}
