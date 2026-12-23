import type { RequestHandler } from 'express';
import { AuthRepository } from '../../auth/repository';
import { AuthService } from '../../auth/service';
import type { IdentityProviders } from '../../auth/types';
import { BillingRepository } from '../../billing/repository';
import { BillingService } from '../../billing/service';
import { AuthMiddleware, newRateLimiter } from '../middleware/middleware';
import { RATE_LIMITS } from '../middleware/constants';
import { BuilderEngineService } from '../../builderEngine/service';
import { CronRepository } from '../../cron/repository';
import { CronService } from '../../cron/service';
import { Cron } from '../cron';
import { WatcherRepository } from '../../watcher/repository';
import { WatcherService } from '../../watcher/service';
import { successFactorsFetcher } from '../../watcher/successFactors';
import type { JobFetcher } from '../../watcher/types';
import { Consumer } from '../queue/consumer';
import { Producer } from '../queue/producer';
import { SettingsRepository } from '../../settings/repository';
import { SettingsService } from '../../settings/service';
import { AuthStrategy } from '../../library/auth.lib';
import { Llm } from '../../library/llm.lib';
import { ResumeRepository } from '../../resume/repository';
import { ResumeService } from '../../resume/service';
import type { LlmClient } from '../../resume/types';
import { TABLES } from '../tables';
import { Postgres } from '../storage/postgres';
import { QueueConnection } from '../queue/connection';
import { newLogger, type Logger } from '../logger/logger';
import type { Config } from './types';

export interface Overrides {
  logger?: Logger;
  identityProviders?: IdentityProviders;
  llm?: LlmClient;
  jobFetcher?: JobFetcher;
}

export interface Dependencies {
  config: Config;
  logger: Logger;
  db: Postgres;
  queue: QueueConnection;
  authMiddleware: AuthMiddleware;
  userLimit: RequestHandler;
  authService: AuthService;
  billingService: BillingService;
  settingsService: SettingsService;
  resumeService: ResumeService;
  cronService: CronService;
  watcherService: WatcherService;
  cron: Cron;
}

export async function loadDeps(config: Config, overrides: Overrides): Promise<Dependencies> {
  const logger = overrides.logger ?? newLogger(config.logLevel);
  const db = new Postgres(config.databaseUrl);
  db.onIdleError((err) => logger.error({ err }, '[INTERNAL][STORAGE][POOL] idle client error'));
  await db.ping();
  await db.checkTables(TABLES);
  logger.info('[INTERNAL][STORAGE][CONNECT] connected to postgres');
  const queue = await QueueConnection.open(config.rabbitmqUrl, (err) => {
    logger.error({ err }, '[INTERNAL][QUEUE][CONNECTION] lost, exiting');
    process.exit(1);
  });
  logger.info('[INTERNAL][QUEUE][CONNECT] connected to rabbitmq');

  const billingService = new BillingService(new BillingRepository(db), config);
  const authService = new AuthService(
    new AuthRepository(db),
    billingService,
    overrides.identityProviders ?? new AuthStrategy(config.google, config.github),
    config,
    logger,
  );
  const builderEngine = new BuilderEngineService();
  const settingsService = new SettingsService(
    new SettingsRepository(db),
    billingService,
    builderEngine,
    config.encryptionKey,
  );
  const producer = await Producer.create(queue, config.queuePrefix, config.queueRetryDelayMs);
  const resumeService = new ResumeService({
    repository: new ResumeRepository(db),
    auth: authService,
    billing: billingService,
    settings: settingsService,
    builderEngine,
    llm:
      overrides.llm ?? new Llm({ anthropic: config.anthropicApiKey, openai: config.openaiApiKey }),
    producer,
    consumer: new Consumer(queue, config.queuePrefix, config.queueRetryDelayMs, logger),
    managedEnabled: config.managedEnabled,
    logger,
  });
  logger.info(
    {
      managed: config.managedEnabled,
      anthropic: Boolean(config.anthropicApiKey),
      openai: Boolean(config.openaiApiKey),
      google: Boolean(config.google.clientId && config.google.clientSecret),
      github: Boolean(config.github.clientId && config.github.clientSecret),
    },
    '[INTERNAL][BOOTSTRAP][DEPENDENCIES] modules ready',
  );
  return {
    config,
    logger,
    db,
    queue,
    authMiddleware: new AuthMiddleware(config.jwtSecret, authService.loadPrincipal, logger),
    userLimit: newRateLimiter(RATE_LIMITS.user, 'user'),
    authService,
    billingService,
    settingsService,
    resumeService,
    cronService: new CronService(new CronRepository(db)),
    watcherService: new WatcherService(
      new WatcherRepository(db),
      overrides.jobFetcher ?? successFactorsFetcher(),
      logger,
    ),
    cron: new Cron(db, logger),
  };
}
