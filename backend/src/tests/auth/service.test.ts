import { expect } from 'chai';
import { startTestApp, type TestApp } from '../seed/app';
import { identities, sso } from '../seed/identities';
import { me, signUp } from '../seed/users';

describe('auth service', () => {
  let t: TestApp;
  // A fresh app per test: rate limit counters and the principal cache start empty.
  beforeEach(async () => {
    t = await startTestApp({ DAILY_TRIAL_GRANTS_LIMIT: '2' }, { identityProviders: identities });
  });
  afterEach(() => t.close());

  it('signs up, stores an argon2id hash and returns tokens', async () => {
    const user = await signUp(t);
    const [row] = await t.app.deps.db.query<{ passwordHash: string; id: string }>(
      'SELECT id, password_hash FROM userdetails',
    );
    expect(row!.id).to.equal(user.id);
    expect(row!.passwordHash).to.match(/^\$argon2id\$v=19\$m=65536,t=3,p=2\$/);
  });

  it('rejects a duplicate email', async () => {
    await signUp(t);
    const res = await t.request('POST', '/api/v1/auth/signup', {
      email: 'USER@example.com',
      password: 'password1',
    });
    expect(res.status).to.equal(409);
    expect(res.body.error.code).to.equal('email_taken');
  });

  it('rejects a wrong password', async () => {
    await signUp(t);
    const res = await t.request('POST', '/api/v1/auth/login', {
      email: 'user@example.com',
      password: 'password2',
    });
    expect(res.status).to.equal(401);
    expect(res.body.error.code).to.equal('invalid_credentials');
  });

  it('skips the password check when NODE_ENV=development', async () => {
    const dev = await startTestApp({ NODE_ENV: 'development' });
    await signUp(dev);
    const res = await dev.request('POST', '/api/v1/auth/login', {
      email: 'user@example.com',
      password: 'anything',
    });
    await dev.close();
    expect(res.status).to.equal(200);
  });

  it('grants the trial once for a verified social account', async () => {
    const first = await sso(t, 'sub-1|social@example.com');
    await sso(t, 'sub-1|social@example.com');
    expect((await me(t, first.body.access_token)).body.credits_left).to.equal(10);
  });

  it('stops granting trials when the daily budget is used up', async () => {
    await sso(t, 'sub-1|a@example.com');
    await sso(t, 'sub-2|b@example.com');
    const third = await sso(t, 'sub-3|c@example.com');
    expect(third.status).to.equal(200);
    expect((await me(t, third.body.access_token)).body.credits_left).to.equal(0);
  });

  it('gives no trial and no linking without a verified email', async () => {
    const res = await sso(t, 'sub-9|', 'github');
    const body = (await me(t, res.body.access_token)).body;
    expect(body.credits_left).to.equal(0);
    expect(body.email).to.equal('');
  });
});
