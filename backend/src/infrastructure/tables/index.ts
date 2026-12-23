import type { UserDetailsTable } from './userdetails.table';
import type { AuthIdentityTable } from './auth_identities.table';
import type { RefreshTokenTable } from './refresh_tokens.table';
import type { FeatureFlagTable } from './feature_flags.table';
import type { SubscriptionTable } from './subscriptions.table';
import type { CreditGrantTable } from './credit_grants.table';
import type { UsageEventTable } from './usage_events.table';
import type { UserSettingsTable } from './usersettingsdetails.table';
import type { UserResumeTable } from './userresumedetails.table';
import type { ModelTable } from './models.table';
import type { WireTable } from './wires.table';
import type { LlmProviderDetailTable } from './llmproviderdetails.table';
import type { PointContactEmailDetailTable } from './pointcontactemaildetails.table';
import type { CronTable } from './cron.table';
import type { WatcherTable } from './watchers.table';
import type { JobPostingTable } from './job_postings.table';

export type {
  UserDetailsTable,
  AuthIdentityTable,
  RefreshTokenTable,
  FeatureFlagTable,
  SubscriptionTable,
  CreditGrantTable,
  UsageEventTable,
  UserSettingsTable,
  UserResumeTable,
  ModelTable,
  WireTable,
  LlmProviderDetailTable,
  PointContactEmailDetailTable,
  CronTable,
  WatcherTable,
  JobPostingTable,
};

export interface TableModels {
  userdetails: UserDetailsTable;
  auth_identities: AuthIdentityTable;
  refresh_tokens: RefreshTokenTable;
  feature_flags: FeatureFlagTable;
  subscriptions: SubscriptionTable;
  credit_grants: CreditGrantTable;
  usage_events: UsageEventTable;
  usersettingsdetails: UserSettingsTable;
  userresumedetails: UserResumeTable;
  models: ModelTable;
  wires: WireTable;
  llmproviderdetails: LlmProviderDetailTable;
  pointcontactemaildetails: PointContactEmailDetailTable;
  cron: CronTable;
  watchers: WatcherTable;
  job_postings: JobPostingTable;
}

export const TABLES = [
  'userdetails',
  'auth_identities',
  'refresh_tokens',
  'feature_flags',
  'subscriptions',
  'credit_grants',
  'usage_events',
  'usersettingsdetails',
  'userresumedetails',
  'models',
  'wires',
  'llmproviderdetails',
  'pointcontactemaildetails',
  'cron',
  'watchers',
  'job_postings',
] as const satisfies readonly (keyof TableModels)[];

export type TableName = (typeof TABLES)[number];
