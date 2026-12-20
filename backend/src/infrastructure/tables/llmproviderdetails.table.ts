/** Which model wrote a wire. */
export interface LlmProviderDetailTable {
  id: string;
  wireId: string;
  provider: string;
  model: string;
  mode: 'managed' | 'byo' | 'local';
  /** false means soft deleted */
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}
