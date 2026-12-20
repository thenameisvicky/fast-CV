import { expect } from 'chai';
import { startTestApp, type TestApp } from '../seed/app';

describe('auth helper', () => {
  let t: TestApp;
  // A fresh app per test: rate limit counters and the principal cache start empty.
  beforeEach(async () => {
    t = await startTestApp();
  });
  afterEach(() => t.close());

  it('keeps the dashboard refresh token in an httpOnly cookie', async () => {
    const header = { 'x-session': 'cookie' };
    const signup = await t.request(
      'POST',
      '/api/v1/auth/signup',
      { email: 'web@example.com', password: 'password1' },
      header,
    );
    expect(signup.body).to.not.have.property('refresh_token');
    const set = signup.headers.get('set-cookie')!;
    expect(set).to.include('HttpOnly').and.include('SameSite=Strict');
    expect(set).to.include('Path=/api/v1/auth');
    const cookie = set.split(';')[0]!;

    // Without the header the cookie is ignored, so another site cannot use it.
    expect((await t.request('POST', '/api/v1/auth/refresh', {}, { cookie })).status).to.equal(401);
    const next = await t.request('POST', '/api/v1/auth/refresh', {}, { ...header, cookie });
    expect(next.status).to.equal(200);
    const rotated = next.headers.get('set-cookie')!.split(';')[0]!;
    expect(rotated).to.not.equal(cookie);

    const out = await t.request('POST', '/api/v1/auth/logout', {}, { ...header, cookie: rotated });
    expect(out.headers.get('set-cookie')).to.include('jumpjob_rt=;');
    const after = await t.request(
      'POST',
      '/api/v1/auth/refresh',
      {},
      { ...header, cookie: rotated },
    );
    expect(after.status).to.equal(401);
  });
});
