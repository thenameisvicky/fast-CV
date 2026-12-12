import type { BaseTable } from './base';

export interface FeatureFlagTable extends BaseTable {
  userId: string;
  key: string;
  enabled: boolean;
}
