import sinon from 'sinon';
import type { LlmClient } from '../../resume/types';
import { startTestApp, type TestApp } from './app';
import { JOB, REPLY, RESUME } from './resume';
import { makePaid, signUp, type TestUser } from './users';

export const reply = { text: REPLY, inputTokens: 2000, outputTokens: 1000 };
export const COST = (2000 * 0.1 + 1000 * 0.5) / 1_000_000;

export const until = async <T>(read: () => Promise<T>, done: (value: T) => boolean): Promise<T> => {
  for (let i = 0; i < 100; i++) {
    const value = await read();
    if (done(value)) return value;
    await new Promise((r) => setTimeout(r, 50));
  }
  throw new Error('condition not reached');
};

export interface WireApp {
  t: TestApp;
  user: TestUser;
  resumeId: string;
  complete: sinon.SinonStub<Parameters<LlmClient['complete']>, ReturnType<LlmClient['complete']>>;
  managed(extra?: object): ReturnType<TestApp['request']>;
  wires(): ReturnType<TestApp['request']>;
  usage(): Promise<{ costUsd: string; creditsSpent: number; isActive: boolean }[]>;
}

/** An app with a stubbed model, one signed-up user and their resume. */
export async function startWireApp(
  env: Record<string, string> = {},
  { paid = false } = {},
): Promise<WireApp> {
  const complete = sinon.stub<
    Parameters<LlmClient['complete']>,
    ReturnType<LlmClient['complete']>
  >();
  const t = await startTestApp(env, { llm: { complete } });
  const user = await signUp(t);
  // Before the first request: the server caches a user's plan for a minute.
  if (paid) await makePaid(t, user.id);
  const created = await t.request(
    'POST',
    '/api/v1/resumes',
    { name: 'main', content: RESUME },
    user.auth,
  );
  const resumeId = created.body.id;
  const models = await t.request('GET', '/api/v1/models', undefined, user.auth);
  const modelId = models.body.find((m: { provider: string }) => m.provider === 'anthropic').id;
  return {
    t,
    user,
    resumeId,
    complete,
    managed: (extra = {}) =>
      t.request(
        'POST',
        '/api/v1/wire/managed',
        { resume_id: resumeId, job_description: JOB, model_id: modelId, ...extra },
        user.auth,
      ),
    wires: () => t.request('GET', '/api/v1/wires', undefined, user.auth),
    usage: () => t.app.deps.db.query('SELECT cost_usd, credits_spent, is_active FROM usage_events'),
  };
}
