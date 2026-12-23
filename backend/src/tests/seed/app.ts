import { Writable } from 'node:stream';
import { createApplication, type Application } from '../../infrastructure/bootstrap/app';
import type { Overrides } from '../../infrastructure/bootstrap/dependencies';
import { newLogger } from '../../infrastructure/logger/logger';
import { setTestEnv } from './env';

export interface TestApp {
  app: Application;
  url: string;
  logs: string[];
  close(): Promise<void>;
  request(
    method: string,
    path: string,
    body?: unknown,
    headers?: Record<string, string>,
  ): Promise<{ status: number; body: any; headers: Headers }>;
}

// Children first.
const TABLES = [
  'job_postings',
  'watchers',
  'pointcontactemaildetails',
  'llmproviderdetails',
  'wires',
  'usage_events',
  'credit_grants',
  'subscriptions',
  'usersettingsdetails',
  'feature_flags',
  'refresh_tokens',
  'auth_identities',
];
/** Boots through the same createApplication() as server.ts; only throng is left out. */
export async function startTestApp(
  env: Record<string, string> = {},
  overrides: Overrides = {},
): Promise<TestApp> {
  setTestEnv(env);
  const logs: string[] = [];
  const sink = new Writable({
    write(chunk, _enc, done) {
      logs.push(String(chunk));
      done();
    },
  });
  const app = await createApplication({ logger: newLogger('info', sink), ...overrides });
  // DELETE, not TRUNCATE: a cascading truncate would also empty the seeded templates.
  for (const table of TABLES) await app.deps.db.query(`DELETE FROM ${table}`);
  await app.deps.db.query('DELETE FROM userresumedetails WHERE user_id IS NOT NULL');
  await app.deps.db.query('DELETE FROM userdetails');
  const url = `http://127.0.0.1:${await app.start(0)}`;
  return {
    app,
    url,
    logs,
    close: () => app.close(),
    async request(method, path, body, headers = {}) {
      const res = await fetch(url + path, {
        method,
        headers: { 'content-type': 'application/json', ...headers },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const text = await res.text();
      const isJson = res.headers.get('content-type')?.includes('json');
      return { status: res.status, body: isJson ? JSON.parse(text) : text, headers: res.headers };
    },
  };
}
