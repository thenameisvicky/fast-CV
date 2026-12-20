import { expect } from 'chai';
import type { Request } from 'express';
import { isAuthenticated } from '../../../infrastructure/middleware';

describe('isAuthenticated', () => {
  it('is true only when the request carries a principal', () => {
    expect(isAuthenticated({ user: { id: 'u1' } } as Request)).to.equal(true);
    expect(isAuthenticated({} as Request)).to.equal(false);
  });
});
