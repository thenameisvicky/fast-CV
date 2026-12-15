export interface Config {
  env: string;
  nodeEnv: string;
  port: number;
  workers: number;
  logLevel: string;
  databaseUrl: string;
  rabbitmqUrl: string;
  queuePrefix: string;
  queueRetryDelayMs: number;
  jwtSecret: Uint8Array;
  encryptionKey: Buffer;
  passwordPepper: string;
  trustedProxyHops: number;
  allowedOrigins: string[];
  engineDir: string;
  google: { clientId: string; clientSecret: string };
  github: { clientId: string; clientSecret: string };
  anthropicApiKey: string;
  openaiApiKey: string;
  managedEnabled: boolean;
  dailySpendLimitUsd: number;
  dailyTrialGrantsLimit: number;
}
