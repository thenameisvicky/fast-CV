import type { BaseTable } from './base';

export interface UserSettingsTable extends BaseTable {
  userId: string;
  defaultProvider: string | null;
  defaultModel: string | null;
  localLlmUrl: string | null;
  /** vendor name to AES-256-GCM sealed key */
  apiKeys: Record<string, string>;
}
