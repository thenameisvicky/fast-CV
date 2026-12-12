import path from 'node:path';
import type { Config } from './types';

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const value = (name: string, fallback = '') => env[name]?.trim() || fallback;
  const required = (name: string) => {
    const v = value(name);
    if (!v) throw new Error(`${name} is required`);
    return v;
  };
  const number = (name: string, fallback: number) => {
    const n = Number(value(name, String(fallback)));
    if (!Number.isFinite(n) || n < 0) throw new Error(`${name} must be a non-negative number`);
    return n;
  };

  const encryptionKey = Buffer.from(required('ENCRYPTION_KEY'), 'base64');
  if (encryptionKey.length !== 32) throw new Error('ENCRYPTION_KEY must be 32 bytes, base64');

  const config: Config = {
    env: required('ENV'),
    nodeEnv: value('NODE_ENV', 'production'),
    port: number('PORT', 8080),
    workers: number('WORKERS', 4),
    logLevel: value('LOG_LEVEL', 'info'),
    databaseUrl: required('DB_URI'),
    rabbitmqUrl: required('RABBITMQ_URL'),
    queuePrefix: value('QUEUE_PREFIX'),
    queueRetryDelayMs: number('QUEUE_RETRY_DELAY_MS', 5000),
    jwtSecret: new TextEncoder().encode(required('JWT_SECRET')),
    encryptionKey,
    passwordPepper: value('PASSWORD_PEPPER'),
    trustedProxyHops: number('TRUSTED_PROXY_HOPS', 0),
    allowedOrigins: value('ALLOWED_ORIGINS')
      .split(',')
      .map((o) => o.trim())
      .filter(Boolean),
    engineDir: path.resolve(value('RESUME_ENGINE_DIR', '../server')),
    google: {
      clientId: value('GOOGLE_CLIENT_ID_WEB'),
      clientSecret: value('GOOGLE_CLIENT_SECRET'),
    },
    github: { clientId: value('GITHUB_CLIENT_ID'), clientSecret: value('GITHUB_CLIENT_SECRET') },
    anthropicApiKey: value('ANTHROPIC_API_KEY'),
    openaiApiKey: value('OPENAI_API_KEY'),
    managedEnabled: value('MANAGED_ENABLED', 'true') !== 'false',
    dailySpendLimitUsd: number('DAILY_SPEND_LIMIT_USD', 20),
    dailyTrialGrantsLimit: number('DAILY_TRIAL_GRANTS_LIMIT', 50),
  };

  // The development login skips the password check, so it must never reach production.
  if (config.nodeEnv === 'development' && config.env === 'production') {
    throw new Error('NODE_ENV=development is not allowed with ENV=production');
  }
  return config;
}
