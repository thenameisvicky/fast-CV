import type { BaseTable } from './base';

export interface UserDetailsTable extends BaseTable {
  email: string | null;
  passwordHash: string | null;
  emailVerified: boolean;
  displayName: string | null;
}
