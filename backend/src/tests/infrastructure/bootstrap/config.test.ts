import { expect } from 'chai';
import { loadConfig } from '../../../infrastructure/bootstrap/config';
import { setTestEnv } from '../../seed/env';

describe('bootstrap config', () => {
  it('fails when required env is missing', () => {
    expect(() => loadConfig({})).to.throw('is required');
  });

  it('refuses the development login in production', () => {
    setTestEnv();
    const env = { ...process.env, ENV: 'production', NODE_ENV: 'development' };
    expect(() => loadConfig(env)).to.throw('not allowed');
  });
});
