import { expect } from 'chai';
import { startTestApp, type TestApp } from '../seed/app';
import { identities, sso } from '../seed/identities';
import { signUp } from '../seed/users';

describe('auth repository', () => {
  let t: TestApp;
  // A fresh app per test: rate limit counters and the principal cache start empty.
  beforeEach(async () => {
    t = await startTestApp({ DAILY_TRIAL_GRANTS_LIMIT: '2' }, { identityProviders: identities });
  });
  afterEach(() => t.close());

  it('rotates refresh tokens and ends every session when an old one is reused', async () => {
    const user = await signUp(t);
    const refresh = (token: string) =>
      t.request('POST', '/api/v1/auth/refresh', { refresh_token: token });

    const first = await refresh(user.refreshToken);
    expect(first.status).to.equal(200);
    expect(first.body.refresh_token).not.to.equal(user.refreshToken);
    expect((await refresh(user.refreshToken)).status).to.equal(401);
    expect((await refresh(first.body.refresh_token)).status).to.equal(401);
  });

  it('revokes the refresh token on logout', async () => {
    const user = await signUp(t);
    await t.request('POST', '/api/v1/auth/logout', { refresh_token: user.refreshToken });
    const res = await t.request('POST', '/api/v1/auth/refresh', {
      refresh_token: user.refreshToken,
    });
    expect(res.status).to.equal(401);
  });

  it('links a verified identity and drops the password nobody proved they owned', async () => {
    const squatter = await signUp(t, 'victim@example.com');
    const owner = await sso(t, 'sub-7|victim@example.com');
    expect(owner.body.user_id).to.equal(squatter.id);

    const login = await t.request('POST', '/api/v1/auth/login', {
      email: 'victim@example.com',
      password: 'password1',
    });
    expect(login.status).to.equal(401);
    const refresh = await t.request('POST', '/api/v1/auth/refresh', {
      refresh_token: squatter.refreshToken,
    });
    expect(refresh.status).to.equal(401);
  });
});
