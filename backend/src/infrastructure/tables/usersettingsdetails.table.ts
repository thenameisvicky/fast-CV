/** A user's default model and their sealed API keys. */
export interface UserSettingsTable {
  id: string;
  userId: string;
  defaultProvider: string | null;
  defaultModel: string | null;
  localLlmUrl: string | null;
  /** vendor name to AES-256-GCM sealed key */
  apiKeys: Record<string, string>;
  /** false means soft deleted */
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}
