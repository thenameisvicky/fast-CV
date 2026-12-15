import { randomBytes } from 'node:crypto';

/** The environment the real bootstrap reads. DB_URI is set by tests/setup. */
export function setTestEnv(overrides: Record<string, string> = {}): void {
  Object.assign(process.env, {
    ENV: 'test',
    NODE_ENV: 'test',
    JWT_SECRET: 'test-secret-that-is-long-enough-for-hs256',
    ENCRYPTION_KEY: randomBytes(32).toString('base64'),
    RABBITMQ_URL: process.env.TEST_RABBITMQ_URL ?? 'amqp://guest:guest@127.0.0.1:5699',
    QUEUE_PREFIX: `test-${randomBytes(4).toString('hex')}.`,
    QUEUE_RETRY_DELAY_MS: '50',
    RESUME_ENGINE_DIR: '../server',
    GOOGLE_CLIENT_ID_WEB: 'google-client',
    GOOGLE_CLIENT_SECRET: 'google-secret',
    GITHUB_CLIENT_ID: 'github-client',
    GITHUB_CLIENT_SECRET: 'github-secret',
    ANTHROPIC_API_KEY: 'test-anthropic',
    OPENAI_API_KEY: 'test-openai',
    MANAGED_ENABLED: 'true',
    DAILY_SPEND_LIMIT_USD: '20',
    DAILY_TRIAL_GRANTS_LIMIT: '50',
    ...overrides,
  });
}
