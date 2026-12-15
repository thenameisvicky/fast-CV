import type { BaseTable } from './base';

export interface AuthIdentityTable extends BaseTable {
  userId: string;
  provider: 'google' | 'github';
  providerSubject: string;
}
