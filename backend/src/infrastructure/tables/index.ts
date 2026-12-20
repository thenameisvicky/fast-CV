export type { UserDetailsTable } from './userdetails.table';
export type { AuthIdentityTable } from './auth_identities.table';
export type { RefreshTokenTable } from './refresh_tokens.table';
export type { FeatureFlagTable } from './feature_flags.table';
export type { SubscriptionTable } from './subscriptions.table';
export type { CreditGrantTable } from './credit_grants.table';
export type { UsageEventTable } from './usage_events.table';
export type { UserSettingsTable } from './usersettingsdetails.table';
export type { UserResumeTable } from './userresumedetails.table';
export type { ModelTable } from './models.table';
export type { WireTable } from './wires.table';
export type { LlmProviderDetailTable } from './llmproviderdetails.table';
export type { PointContactEmailDetailTable } from './pointcontactemaildetails.table';

/** Every table of the database. The server checks at startup that they all exist. */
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
] as const;

export type TableName = (typeof TABLES)[number];
