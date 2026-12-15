import { Postgres } from '../infrastructure/storage/postgres';
import { QueueConnection } from '../infrastructure/queue/connection';
import { newLogger, type Logger } from '../infrastructure/logger/logger';
import type { Config } from './types';

export interface Overrides {
  logger?: Logger;
}

export interface Dependencies {
  config: Config;
  logger: Logger;
  db: Postgres;
  queue: QueueConnection;
  wireService: { startConsumers(): Promise<void> };
}

export async function loadDeps(config: Config, overrides: Overrides): Promise<Dependencies> {
  const logger = overrides.logger ?? newLogger(config.logLevel);
  const db = new Postgres(config.databaseUrl);
  db.onIdleError((err) => logger.error({ err }, '[INTERNAL][STORAGE][POOL] idle client error'));
  await db.ping();
  const queue = await QueueConnection.open(config.rabbitmqUrl, (err) => {
    logger.error({ err }, '[INTERNAL][QUEUE][CONNECTION] lost, exiting');
    process.exit(1);
  });
  return { config, logger, db, queue, wireService: { startConsumers: async () => undefined } };
}
