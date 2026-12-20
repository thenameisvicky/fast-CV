import type { IdentityProviders, SsoRequest } from '../../auth/types';
import type { TestApp } from './app';

/** A sign-in provider whose "code" carries the identity: subject|verified email */
export const identities: IdentityProviders = {
  publicClientIds: () => ({ google: 'g', github: 'h' }),
  async exchange({ code }: SsoRequest) {
    const [subject, email] = code.split('|');
    return { subject: subject!, email: email || null, name: 'Social User' };
  },
};

export const sso = (t: TestApp, code: string, provider = 'google') =>
  t.request('POST', '/api/v1/auth/sso', {
    provider,
    code,
    code_verifier: 'v'.repeat(43),
    redirect_uri: 'https://app.example.com/callback',
  });
