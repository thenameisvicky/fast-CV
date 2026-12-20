/** The AI models offered in managed mode, with their prices. */
export interface ModelTable {
  id: string;
  provider: 'anthropic' | 'openai';
  modelId: string;
  label: string;
  priceInPerMtok: string;
  priceOutPerMtok: string;
  creditMultiplier: number;
  enabled: boolean;
  /** false means soft deleted */
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}
