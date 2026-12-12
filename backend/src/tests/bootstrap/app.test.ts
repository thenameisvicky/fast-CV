import { expect } from 'chai';
import { Client } from 'pg';
import { loadConfig } from '../../bootstrap/config';
import { applyMigrations } from '../../infrastructure/storage/migrate';
import { startTestApp, type TestApp } from '../seed/app';
import { setTestEnv } from '../seed/env';

describe('bootstrap', () => {
  let t: TestApp;
  before(async () => {
    t = await startTestApp();
  });
  after(() => t.close());

  it('serves GET /_health', async () => {
    const res = await t.request('GET', '/_health');
    expect(res.status).to.equal(200);
    expect(res.body).to.deep.equal({ status: 'ok' });
    expect(res.headers.get('x-request-id')).to.be.a('string');
  });

  it('returns the error shape for an unknown route', async () => {
    const res = await t.request('GET', '/nope');
    expect(res.status).to.equal(404);
    expect(res.body.error.code).to.equal('not_found');
  });

  it('fails when required env is missing', () => {
    expect(() => loadConfig({})).to.throw('is required');
  });

  it('refuses the development login in production', () => {
    setTestEnv();
    const env = { ...process.env, ENV: 'production', NODE_ENV: 'development' };
    expect(() => loadConfig(env)).to.throw('not allowed');
  });

  it('logs the call site of each line', () => {
    t.app.deps.logger.info('probe');
    expect(JSON.parse(t.logs.at(-1)!).caller).to.match(
      /^src\/tests\/bootstrap\/app\.test\.ts:\d+$/,
    );
  });
});

describe('migrations', () => {
  it('apply to an empty database, twice, and create no extra indexes', async () => {
    const admin = new Client({ connectionString: process.env.DB_URI });
    await admin.connect();
    await admin.query('DROP DATABASE IF EXISTS empty_db');
    await admin.query('CREATE DATABASE empty_db');
    const url = process.env.DB_URI!.replace(/\/[^/]+$/, '/empty_db');
    await applyMigrations(url);
    await applyMigrations(url);

    const client = new Client({ connectionString: url });
    await client.connect();
    const tables = await client.query(
      `SELECT table_name, count(*) FILTER (WHERE column_name = 'is_active') AS soft_delete
       FROM information_schema.columns WHERE table_schema = 'public' GROUP BY table_name`,
    );
    const indexes = await client.query(
      `SELECT c.relname FROM pg_index i JOIN pg_class c ON c.oid = i.indexrelid
       JOIN pg_namespace n ON n.oid = c.relnamespace
       WHERE n.nspname = 'public' AND NOT EXISTS
         (SELECT 1 FROM pg_constraint k WHERE k.conindid = i.indexrelid)`,
    );
    await client.end();
    await admin.query('DROP DATABASE empty_db');
    await admin.end();

    expect(tables.rows).to.have.length(13);
    expect(tables.rows.filter((r) => r.soft_delete !== '1')).to.deep.equal([]);
    expect(indexes.rows).to.deep.equal([]);
  });
});
