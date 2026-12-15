import throng from 'throng';
import { ClusterMemoryStorePrimary } from '@express-rate-limit/cluster-memory-store';
import { createApplication } from './src/bootstrap/app';
import { loadConfig } from './src/bootstrap/config';

const config = loadConfig(); // fail before forking

void throng({
  count: config.workers,
  grace: 10_000,
  // The primary holds the rate limit counters that all workers share.
  master: () => new ClusterMemoryStorePrimary().init(),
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
