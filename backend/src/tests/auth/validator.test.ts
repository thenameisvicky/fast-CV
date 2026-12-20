import { expect } from 'chai';
import { startTestApp, type TestApp } from '../seed/app';

describe('auth validator', () => {
  let t: TestApp;
  // A fresh app per test: rate limit counters and the principal cache start empty.
  beforeEach(async () => {
    t = await startTestApp();
  });
  afterEach(() => t.close());

  it('returns field errors for a bad payload', async () => {
    const res = await t.request('POST', '/api/v1/auth/signup', { email: 'no', password: 'short' });
    expect(res.status).to.equal(400);
    expect(res.body.error.fields).to.have.keys('email', 'password');
  });
});
