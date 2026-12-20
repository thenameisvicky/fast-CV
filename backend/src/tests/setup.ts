import { rm, mkdtemp } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import { applyMigrations } from '../infrastructure/storage/migrate';

const freePort = () =>
  new Promise<number>((resolve) => {
    const server = net.createServer().listen(0, '127.0.0.1', () => {
      const { port } = server.address() as net.AddressInfo;
      server.close(() => resolve(port));
    });
  });

let stop: (() => Promise<void>) | undefined;

/** One embedded Postgres 16 per run, with the real migrations. RabbitMQ comes from Compose. */
export const mochaHooks = {
  async beforeAll(this: Mocha.Context) {
    this.timeout(120_000);
    const { default: EmbeddedPostgres } = await import('embedded-postgres');
    const dir = await mkdtemp(path.join(os.tmpdir(), 'jumpjob-pg-'));
    const port = await freePort();
    const pg = new EmbeddedPostgres({
      databaseDir: dir,
      user: 'postgres',
      password: 'postgres',
      port,
      persistent: false,
      onLog: () => undefined,
    });
    await pg.initialise();
    await pg.start();
    await pg.createDatabase('jumpjob_test');
    stop = async () => {
      await pg.stop();
      await rm(dir, { recursive: true, force: true });
    };
    const url = `postgres://postgres:postgres@127.0.0.1:${port}/jumpjob_test`;
    await applyMigrations(url);
    process.env.DB_URI = url;
  },
  async afterAll() {
    await stop?.();
  },
};
