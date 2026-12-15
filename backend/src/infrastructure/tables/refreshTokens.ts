import type { BaseTable } from './base';

export interface RefreshTokenTable extends BaseTable {
  userId: string;
  tokenHash: string;
  expiresAt: Date;
  revokedAt: Date | null;
  replacedBy: string | null;
}
