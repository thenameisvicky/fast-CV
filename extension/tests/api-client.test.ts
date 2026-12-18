import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApi, describeError, finishSignIn, startSignIn, type Session } from '@jumpjob/shared';

const BASE = 'http://api.test/api/v1';
const server = setupServer();
beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

const me = {
  email: 'a@b.co',
  full_name: null,
  plan: 'free',
  is_paid: false,
  credits_left: 3,
  resets_on: null,
};
const failure = (status: number, code: string, message: string, headers?: Record<string, string>) =>
  HttpResponse.json({ error: { code, message } }, { status, headers });

describe('api client', () => {
  let held: { access: string; refresh: string } | null;
  const signedOut = vi.fn();
  const session: Session = {
    access: async () => held?.access,
    save: async (t) => void (held = { access: t.access_token, refresh: t.refresh_token! }),
    refreshBody: async () => (held ? { refresh_token: held.refresh } : null),
    clear: async () => void (held = null),
  };
  const api = createApi({ baseUrl: BASE, session, onSignedOut: signedOut });

  beforeEach(() => {
    held = { access: 'old', refresh: 'r1' };
    signedOut.mockClear();
  });

  const guardedMe = http.get(`${BASE}/me`, ({ request }) =>
    request.headers.get('authorization') === 'Bearer new'
      ? HttpResponse.json(me)
      : failure(401, 'invalid_token', 'expired'),
  );

  it('refreshes once for calls that expire together, then retries them', async () => {
    let refreshes = 0;
    server.use(
      guardedMe,
      http.post(`${BASE}/auth/refresh`, async ({ request }) => {
        refreshes++;
        expect(await request.json()).toEqual({ refresh_token: 'r1' });
        return HttpResponse.json({ access_token: 'new', refresh_token: 'r2', user_id: 'u' });
      }),
    );
    const answers = await Promise.all([api.me(), api.me(), api.me()]);
    expect(answers.map((a) => a.credits_left)).toEqual([3, 3, 3]);
    expect(refreshes).toBe(1);
    expect(held).toEqual({ access: 'new', refresh: 'r2' });
  });

  it('signs out when the refresh is refused', async () => {
    server.use(
      guardedMe,
      http.post(`${BASE}/auth/refresh`, () => failure(401, 'invalid_token', 'session expired')),
    );
    await expect(api.me()).rejects.toMatchObject({ status: 401 });
    expect(held).toBeNull();
    expect(signedOut).toHaveBeenCalled();
  });

  it('keeps the sign-in when the refresh fails for another reason', async () => {
    server.use(guardedMe, http.post(`${BASE}/auth/refresh`, () => failure(429, 'rate', 'slow down')));
    await expect(api.me()).rejects.toMatchObject({ status: 429 });
    expect(held).not.toBeNull();
  });

  it('does not treat a wrong password as an expired session', async () => {
    server.use(
      http.post(`${BASE}/auth/login`, () =>
        failure(401, 'invalid_credentials', 'invalid email or password'),
      ),
    );
    const error = await api.login('a@b.co', 'nope').catch((e) => e);
    expect(describeError(error)).toBe('invalid email or password');
    expect(signedOut).not.toHaveBeenCalled();
  });

  it('rejects a reply that is not the expected shape', async () => {
    held = { access: 'new', refresh: 'r' };
    server.use(http.get(`${BASE}/me`, () => HttpResponse.json({ email: 1 })));
    await expect(api.me()).rejects.toMatchObject({ code: 'bad_response' });
  });

  it('keeps unknown resume fields, so an edit loses nothing', async () => {
    held = { access: 'new', refresh: 'r' };
    server.use(
      http.get(`${BASE}/resumes/1`, () =>
        HttpResponse.json({
          id: '1',
          name: 'n',
          is_template: false,
          updated_at: 'now',
          content: { name: 'A', custom: { kept: true } },
        }),
      ),
    );
    expect((await api.resume('1')).content.custom).toEqual({ kept: true });
  });

  it.each([
    [402, 'no_credits', 'no credits left', 'Top up'],
    [503, 'unavailable', 'managed AI is temporarily off', 'local model'],
    [500, 'internal', 'stack trace here', 'on our side (request req-9)'],
  ])('explains a %i', async (status, code, message, expected) => {
    held = { access: 'new', refresh: 'r' };
    server.use(
      http.get(`${BASE}/me`, () => failure(status, code, message, { 'x-request-id': 'req-9' })),
    );
    const text = describeError(await api.me().catch((e) => e));
    expect(text).toContain(expected);
    expect(text).not.toContain('stack trace');
  });

  it('says how long to wait on a 429', async () => {
    held = { access: 'new', refresh: 'r' };
    server.use(http.get(`${BASE}/me`, () => failure(429, 'rate', 'x', { 'retry-after': '12' })));
    expect(describeError(await api.me().catch((e) => e))).toContain('12 seconds');
  });
});

describe('social sign-in', () => {
  it('sends a PKCE challenge and only accepts its own state', async () => {
    const { url, pending } = await startSignIn('google', 'client', 'https://x.test/cb');
    const query = new URL(url).searchParams;
    expect(query.get('code_challenge_method')).toBe('S256');
    expect(query.get('code_challenge')).not.toBe(pending.verifier);

    const good = `https://x.test/cb?code=abc&state=${pending.state}`;
    expect(finishSignIn(good, pending, 'https://x.test/cb')).toMatchObject({
      code: 'abc',
      code_verifier: pending.verifier,
    });
    expect(() => finishSignIn('https://x.test/cb?code=abc&state=other', pending, 'x')).toThrow();
  });
});
