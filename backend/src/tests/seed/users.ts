import { expect } from 'chai';
import type { TestApp } from './app';

export interface TestUser {
  id: string;
  email: string;
  token: string;
  refreshToken: string;
  auth: Record<string, string>;
}

export async function signUp(t: TestApp, email = 'user@example.com'): Promise<TestUser> {
  const res = await t.request('POST', '/api/v1/auth/signup', { email, password: 'password1' });
  expect(res.status, JSON.stringify(res.body)).to.equal(201);
  return {
    id: res.body.user_id,
    email,
    token: res.body.access_token,
    refreshToken: res.body.refresh_token,
    auth: { authorization: `Bearer ${res.body.access_token}` },
  };
}

export const me = (t: TestApp, token: string, headers: Record<string, string> = {}) =>
  t.request('GET', '/api/v1/me', undefined, { authorization: `Bearer ${token}`, ...headers });

/** What the payment webhook will write once payments exist. */
export async function makePaid(
  t: TestApp,
  userId: string,
  plan: 'go' | 'pro' = 'go',
  period: 'monthly' | 'quarterly' | 'yearly' = 'monthly',
): Promise<void> {
  await t.app.deps.db.query(
    `INSERT INTO subscriptions (user_id, plan, billing_period, status, current_period_end)
     VALUES ($1, $2, $3, 'active', now() + interval '20 days')`,
    [userId, plan, period],
  );
}
