import { expect } from 'chai';
import { exportJWK, generateKeyPair, SignJWT } from 'jose';
import sinon from 'sinon';
import type { SsoRequest } from '../../auth/types';
import { AuthStrategy } from '../../library/auth.lib';

const request: SsoRequest = {
  provider: 'google',
  code: 'code',
  code_verifier: 'v'.repeat(43),
  redirect_uri: 'https://app.example.com/callback',
  nonce: 'nonce-1234',
};

const json = (body: unknown) =>
  new Response(JSON.stringify(body), { headers: { 'content-type': 'application/json' } });

describe('auth strategy', () => {
  const providers = () =>
    new AuthStrategy(
      { clientId: 'gid', clientSecret: 's' },
      { clientId: 'hid', clientSecret: 's' },
    );
  afterEach(() => sinon.restore());

  async function fakeGoogle(claims: Record<string, unknown>, audience = 'gid') {
    const { publicKey, privateKey } = await generateKeyPair('RS256');
    const jwk = { ...(await exportJWK(publicKey)), kid: 'k1', alg: 'RS256' };
    const idToken = await new SignJWT(claims)
      .setProtectedHeader({ alg: 'RS256', kid: 'k1' })
      .setSubject('google-sub')
      .setIssuer('https://accounts.google.com')
      .setAudience(audience)
      .setExpirationTime('5m')
      .sign(privateKey);
    return sinon
      .stub(globalThis, 'fetch')
      .callsFake(async (url) =>
        String(url).includes('/certs') ? json({ keys: [jwk] }) : json({ id_token: idToken }),
      );
  }

  it('sends the PKCE verifier and reads a verified Google email', async () => {
    const fetch = await fakeGoogle({
      email: 'A@Example.com',
      email_verified: true,
      nonce: 'nonce-1234',
    });
    const identity = await providers().exchange(request);
    expect(identity).to.include({ subject: 'google-sub', email: 'a@example.com' });
    const body = fetch.firstCall.args[1]!.body as URLSearchParams;
    expect(body.get('code_verifier')).to.equal(request.code_verifier);
  });

  it('rejects a wrong nonce and a wrong audience', async () => {
    await fakeGoogle({ nonce: 'other' });
    await rejects(providers().exchange(request));
    sinon.restore();
    await fakeGoogle({ nonce: 'nonce-1234' }, 'someone-else');
    await rejects(providers().exchange(request));
  });

  it('takes only the verified primary GitHub email', async () => {
    sinon.stub(globalThis, 'fetch').callsFake(async (url) => {
      if (String(url).includes('access_token')) return json({ access_token: 't' });
      if (String(url).endsWith('/emails')) {
        return json([{ email: 'x@example.com', primary: true, verified: false }]);
      }
      return json({ id: 42, login: 'octo' });
    });
    const identity = await providers().exchange({ ...request, provider: 'github' });
    expect(identity).to.deep.equal({ subject: '42', email: null, name: 'octo' });
  });

  async function rejects(promise: Promise<unknown>) {
    const error = await promise.then(
      () => null,
      (err) => err,
    );
    expect(error?.code).to.equal('invalid_token');
  }
});
