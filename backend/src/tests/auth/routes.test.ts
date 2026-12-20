import { expect } from 'chai';
import { startTestApp, type TestApp } from '../seed/app';

describe('auth routes', () => {
  let t: TestApp;
  // A fresh app per test: rate limit counters and the principal cache start empty.
  beforeEach(async () => {
    t = await startTestApp();
  });
  afterEach(() => t.close());

  it('limits sign-in attempts to 10 a minute per IP', async () => {
    let last;
    for (let i = 0; i < 11; i++) {
      last = await t.request('POST', '/api/v1/auth/login', {
        email: 'a@b.co',
        password: 'password1',
      });
    }
    expect(last!.status).to.equal(429);
    expect(last!.headers.get('retry-after')).to.be.a('string');
  });
});
