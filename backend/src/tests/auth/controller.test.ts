import { expect } from 'chai';
import { startTestApp, type TestApp } from '../seed/app';
import { signUp } from '../seed/users';

describe('auth controller', () => {
  let t: TestApp;
  // A fresh app per test: rate limit counters and the principal cache start empty.
  beforeEach(async () => {
    t = await startTestApp();
  });
  afterEach(() => t.close());

  it('never logs passwords or tokens', async () => {
    const user = await signUp(t);
    await t.request('POST', '/api/v1/auth/login', {
      email: user.email,
      password: 'hunter2-secret',
    });
    const log = t.logs.join('');
    expect(log).to.contain('[INTERNAL][AUTH][LOGIN]');
    expect(log).not.to.contain('hunter2-secret');
    expect(log).not.to.contain(user.token);
    expect(log).not.to.contain(user.refreshToken);
  });
});
