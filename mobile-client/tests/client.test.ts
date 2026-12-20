import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { api } from '@/api';
import { craft } from '@/api/craft';
import { auth } from '@/api/session';
import { setKey } from '@/store/keys';
import { resume, secure } from './fakes';

jest.mock('expo-secure-store', () => require('./fakes').secureStore);

const BASE = 'http://localhost:8080/api/v1';
const server = setupServer();
beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
beforeEach(() => secure.clear());
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

const signIn = () => {
  secure.set('jumpjob.access', 'old');
  secure.set('jumpjob.refresh', 'refresh-1');
};
const me = { email: 'a@b.in', full_name: null, plan: 'free', is_paid: false, credits_left: 3, resets_on: null };

test('many requests with a stale token share one refresh', async () => {
  signIn();
  let refreshes = 0;
  server.use(
    http.get(`${BASE}/me`, ({ request }) =>
      request.headers.get('authorization') === 'Bearer new'
        ? HttpResponse.json(me)
        : HttpResponse.json({ error: { code: 'invalid_token', message: 'expired' } }, { status: 401 }),
    ),
    http.post(`${BASE}/auth/refresh`, () => {
      refreshes++;
      return HttpResponse.json({ access_token: 'new', refresh_token: 'refresh-2', user_id: 'u' });
    }),
  );
  await Promise.all([api.me(), api.me(), api.me()]);
  expect(refreshes).toBe(1);
  expect(secure.get('jumpjob.refresh')).toBe('refresh-2');
});

test('a refused refresh signs out and forgets the tokens', async () => {
  signIn();
  const refused = () => HttpResponse.json({ error: { code: 'invalid_token', message: 'no' } }, { status: 401 });
  server.use(http.get(`${BASE}/me`, refused), http.post(`${BASE}/auth/refresh`, refused));
  await expect(api.me()).rejects.toMatchObject({ status: 401 });
  expect(secure.size).toBe(0);
  expect(auth.get().status).toBe('out');
});

test('own-key crafting never sends the key to our backend', async () => {
  signIn();
  await setKey('gemini', 'SECRET-KEY');
  const toBackend: string[] = [];
  let toProvider = 0;
  const seen = async (request: Request) =>
    toBackend.push(JSON.stringify([...request.headers]) + request.url + (await request.clone().text()));
  server.use(
    http.get(`${BASE}/resumes/r1`, async ({ request }) => (await seen(request), HttpResponse.json(resume))),
    http.post(`${BASE}/wire/render`, async ({ request }) => {
      await seen(request);
      return HttpResponse.json({ run: resume.content });
    }),
    http.post(`${BASE}/wire/save`, async ({ request }) => (await seen(request), HttpResponse.json({ wire_id: 'w9' }))),
    http.post(/generativelanguage\.googleapis\.com/, () => {
      toProvider++;
      return HttpResponse.json({ candidates: [{ content: { parts: [{ text: '{"title":"Engineer","keywords":[]}' }] } }] });
    }),
  );
  const id = await craft({ resumeId: 'r1', jobText: 'x'.repeat(100), mode: 'byo', vendor: 'gemini' }, () => {});
  expect(id).toBe('w9');
  expect(toProvider).toBeGreaterThan(0);
  expect(toBackend).toHaveLength(3);
  expect(toBackend.join()).not.toContain('SECRET-KEY');
});

test('the plans page is asked for with the sign-in in the header', async () => {
  signIn();
  server.use(
    http.get(`${BASE}/billing/plans`, ({ request }) =>
      request.headers.get('authorization') === 'Bearer old' && !new URL(request.url).search
        ? HttpResponse.html('<h1>Plans</h1>')
        : HttpResponse.json({ error: { code: 'unauthorized', message: 'no' } }, { status: 401 }),
    ),
  );
  expect(await api.plansPage()).toBe('<h1>Plans</h1>');
});
