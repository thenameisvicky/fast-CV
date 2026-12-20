import { randomBytes } from 'node:crypto';
import { expect } from 'chai';
import { open, seal } from '../../settings/helper';

describe('settings helper', () => {
  const key = randomBytes(32);

  it('seals a key so only the same encryption key opens it', () => {
    const sealed = seal(key, 'sk-secret');
    expect(Buffer.from(sealed, 'base64').toString('latin1')).to.not.contain('sk-secret');
    expect(open(key, sealed)).to.equal('sk-secret');
    expect(() => open(randomBytes(32), sealed)).to.throw();
  });
});
