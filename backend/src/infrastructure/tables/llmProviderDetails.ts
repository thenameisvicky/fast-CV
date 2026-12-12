import type { BaseTable } from './base';

export interface LlmProviderDetailTable extends BaseTable {
  wireId: string;
  provider: string;
  model: string;
  mode: 'managed' | 'byo' | 'local';
}
