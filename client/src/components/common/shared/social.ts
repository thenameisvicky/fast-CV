// Authorization code with PKCE. Only the public client id is involved on this side.

export type Social = 'google' | 'github';

const AUTHORIZE: Record<Social, [string, string]> = {
  google: ['https://accounts.google.com/o/oauth2/v2/auth', 'openid email profile'],
  github: ['https://github.com/login/oauth/authorize', 'read:user user:email'],
};

export interface PendingSignIn {
  provider: Social;
  verifier: string;
  state: string;
  nonce: string;
}

/** What PKCE needs from the platform. Browsers have both built in. */
export interface PkcePrimitives {
  random(bytes: number): Uint8Array;
  sha256(text: string): Promise<Uint8Array>;
}

const webCrypto: PkcePrimitives = {
  random: (bytes) => crypto.getRandomValues(new Uint8Array(bytes)),
  sha256: async (text) =>
    new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))),
};

const base64Url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

export async function startSignIn(
  provider: Social,
  clientId: string,
  redirectUri: string,
  { random, sha256 }: PkcePrimitives = webCrypto,
) {
  const randomToken = () => base64Url(random(32));
  const pending: PendingSignIn = {
    provider,
    verifier: randomToken(),
    state: randomToken(),
    nonce: randomToken(),
  };
  const digest = await sha256(pending.verifier);
  const [url, scope] = AUTHORIZE[provider];
  const query = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope,
    state: pending.state,
    nonce: pending.nonce,
    code_challenge: base64Url(digest),
    code_challenge_method: 'S256',
  });
  return { url: `${url}?${query}`, pending };
}

/** Turns the address the provider sent the user back to into the /auth/sso body. */
export function finishSignIn(
  returnedTo: string,
  pending: PendingSignIn | null,
  redirectUri: string,
) {
  const params = new URL(returnedTo).searchParams;
  const code = params.get('code');
  if (!pending || !code || params.get('state') !== pending.state) {
    throw new Error('Sign-in was not completed.');
  }
  return {
    provider: pending.provider,
    code,
    code_verifier: pending.verifier,
    redirect_uri: redirectUri,
    nonce: pending.nonce,
  };
}
