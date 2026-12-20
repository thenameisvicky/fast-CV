import { expect } from 'chai';
import { SignJWT } from 'jose';
import { startTestApp, type TestApp } from '../../seed/app';
import { me, signUp } from '../../seed/users';

describe('auth middleware', () => {
  let t: TestApp;
  // A fresh app per test: rate limit counters and the principal cache start empty.
  beforeEach(async () => {
    t = await startTestApp();
  });
  afterEach(() => t.close());

  it('rejects an expired access token', async () => {
    const user = await signUp(t);
    const past = Math.floor(Date.now() / 1000) - 3600;
    const expired = await new SignJWT()
      .setProtectedHeader({ alg: 'HS256' })
      .setSubject(user.id)
      .setIssuer('jumpjob')
      .setAudience('jumpjob-backend')
      .setIssuedAt(past - 900)
      .setExpirationTime(past)
      .sign(t.app.config.jwtSecret);
    expect((await me(t, expired)).status).to.equal(401);
  });

  it('ignores forged plan and user headers', async () => {
    const user = await signUp(t);
    const res = await me(t, user.token, { 'x-plan': 'managed', 'x-user-id': 'someone-else' });
    expect(res.body.plan).to.equal('free');
    expect(res.body.is_paid).to.equal(false);
    expect(res.body.user_id).to.equal(user.id);
  });
});
