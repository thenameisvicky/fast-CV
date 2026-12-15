import type { BaseTable } from './base';

export interface ModelTable extends BaseTable {
  provider: 'anthropic' | 'openai';
  modelId: string;
  label: string;
  priceInPerMtok: string;
  priceOutPerMtok: string;
  creditMultiplier: number;
  enabled: boolean;
}
