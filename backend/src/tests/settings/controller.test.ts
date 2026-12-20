import { expect } from 'chai';
import { startTestApp, type TestApp } from '../seed/app';
import { signUp, type TestUser } from '../seed/users';

describe('settings controller', () => {
  let t: TestApp;
  let user: TestUser;
  beforeEach(async () => {
    t = await startTestApp();
    user = await signUp(t);
  });
  afterEach(() => t.close());

  it('stores API keys encrypted and never returns or logs them', async () => {
    const res = await t.request(
      'PUT',
      '/api/v1/settings',
      { default_provider: 'anthropic', api_keys: { anthropic: 'sk-ant-secret-value' } },
      user.auth,
    );
    expect(res.status, JSON.stringify(res.body)).to.equal(200);
    expect(res.body.saved_keys).to.deep.equal(['anthropic']);
    expect(JSON.stringify(res.body)).to.not.contain('sk-ant-secret-value');

    const [row] = await t.app.deps.db.query<{ apiKeys: unknown }>(
      'SELECT api_keys FROM usersettingsdetails',
    );
    expect(JSON.stringify(row)).to.not.contain('sk-ant-secret-value');
    expect(t.logs.join('')).to.not.contain('sk-ant-secret-value');
  });
});
