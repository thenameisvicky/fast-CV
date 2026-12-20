import throng from 'throng';
import { ClusterMemoryStorePrimary } from '@express-rate-limit/cluster-memory-store';
import { createApplication } from './src/infrastructure/bootstrap/app';
import { loadConfig } from './src/infrastructure/bootstrap/config';
import { newLogger } from './src/infrastructure/logger/logger';

const config = loadConfig();
const logger = newLogger(config.logLevel);

void throng({
  count: config.workers,
  grace: 10_000,
  master: () => {
    logger.info(
      {
        env: config.env,
        nodeEnv: config.nodeEnv,
        port: config.port,
        workers: config.workers,
        logLevel: config.logLevel,
      },
      '[INTERNAL][BOOTSTRAP][CONFIG] loaded',
    );
    new ClusterMemoryStorePrimary().init();
    logger.info('[INTERNAL][BOOTSTRAP][RATE_LIMIT] shared store initialised, starting workers');
  },
  worker: async (id, disconnect) => {
    try {
      const app = await createApplication();
      await app.start();
      const stop = async () => {
        await app.close();
        disconnect();
      };
      process.once('SIGTERM', stop);
      process.once('SIGINT', stop);
    } catch (err) {
      console.error(`[INTERNAL][BOOTSTRAP][START] worker ${id} failed`, err);
      process.exit(1);
    }
  },
});
