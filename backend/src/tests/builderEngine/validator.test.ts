import { expect } from 'chai';
import { startTestApp, type TestApp } from '../seed/app';
import { RESUME } from '../seed/resume';
import { signUp, type TestUser } from '../seed/users';

describe('builder engine validator', () => {
  let t: TestApp;
  let user: TestUser;
  beforeEach(async () => {
    t = await startTestApp();
    user = await signUp(t);
  });
  afterEach(() => t.close());

  it('rejects links and ids that could break out of the page', async () => {
    for (const content of [
      { ...RESUME, contacts: [{ label: 'x', url: 'javascript:alert(1)' }] },
      { ...RESUME, skills: [{ id: '"><script>', label: 'x', items: [] }] },
    ]) {
      const res = await t.request('POST', '/api/v1/resumes', { name: 'x', content }, user.auth);
      expect(res.status).to.equal(400);
    }
  });
});
