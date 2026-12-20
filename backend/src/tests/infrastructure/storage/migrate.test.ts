import { readFileSync } from 'node:fs';
import { expect } from 'chai';
import { Client } from 'pg';
import { applyMigrations } from '../../../infrastructure/storage/migrate';
import { startTestApp } from '../../seed/app';
import { signUp } from '../../seed/users';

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

  it('maps the old managed plan to go', async () => {
    const t = await startTestApp();
    const user = await signUp(t);
    await t.app.deps.db.query('ALTER TABLE subscriptions DROP CONSTRAINT subscriptions_plan_check');
    await t.app.deps.db.query(
      `INSERT INTO subscriptions (user_id, plan, status, current_period_end)
       VALUES ($1, 'managed', 'active', now() + interval '20 days')`,
      [user.id],
    );
    const migration = readFileSync('migrations/006_plans.sql', 'utf8').replace(/^--.*$/gm, '');
    for (const statement of migration.split(';').filter((s) => s.trim())) {
      await t.app.deps.db.query(statement);
    }
    const billing = await t.request('GET', '/api/v1/billing', undefined, user.auth);
    await t.close();
    expect(billing.body.plan).to.equal('go');
  });
});
