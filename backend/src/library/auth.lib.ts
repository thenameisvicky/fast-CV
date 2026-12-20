import { createRemoteJWKSet, jwtVerify } from 'jose';
import { AppError, UnauthorizedError, ValidationError } from '../infrastructure/http/types';
import {
  GITHUB_API_URL,
  GITHUB_TOKEN_URL,
  GOOGLE_ISSUERS,
  GOOGLE_JWKS_URL,
  GOOGLE_TOKEN_URL,
  PROVIDER_TIMEOUT_MS,
} from '../auth/constants';
import type { Identity, IdentityProviders, OAuthCredentials, SsoRequest } from '../auth/types';

export class AuthStrategy implements IdentityProviders {
  private googleKeys?: ReturnType<typeof createRemoteJWKSet>;

  constructor(
    private readonly google: OAuthCredentials,
    private readonly github: OAuthCredentials,
  ) {}

  publicClientIds() {
    return { google: this.google.clientId, github: this.github.clientId };
  }

  exchange(request: SsoRequest): Promise<Identity> {
    const credentials = request.provider === 'google' ? this.google : this.github;
    if (!credentials.clientId || !credentials.clientSecret) {
      throw new AppError(400, 'invalid_provider', 'this sign-in provider is not configured');
    }
    return request.provider === 'google' ? this.fromGoogle(request) : this.fromGithub(request);
  }

  private async requestJson(url: string, init: RequestInit): Promise<any> {
    const res = await fetch(url, { ...init, signal: AbortSignal.timeout(PROVIDER_TIMEOUT_MS) });
    if (!res.ok) throw new UnauthorizedError('sign-in was rejected', 'invalid_token');
    return res.json();
  }

  private tokenRequest(request: SsoRequest, credentials: OAuthCredentials): RequestInit {
    return {
      method: 'POST',
      headers: { accept: 'application/json' },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        client_id: credentials.clientId,
        client_secret: credentials.clientSecret,
        code: request.code,
        code_verifier: request.code_verifier,
        redirect_uri: request.redirect_uri,
      }),
    };
  }

  private async fromGoogle(request: SsoRequest): Promise<Identity> {
    if (!request.nonce) {
      throw new ValidationError('invalid sso payload', { nonce: 'nonce is required' });
    }
    const tokens = await this.requestJson(
      GOOGLE_TOKEN_URL,
      this.tokenRequest(request, this.google),
    );
    this.googleKeys ??= createRemoteJWKSet(new URL(GOOGLE_JWKS_URL));
    let claims;
    try {
      ({ payload: claims } = await jwtVerify(String(tokens.id_token), this.googleKeys, {
        issuer: GOOGLE_ISSUERS,
        audience: this.google.clientId,
        requiredClaims: ['sub', 'exp'],
        clockTolerance: 30,
      }));
    } catch (cause) {
      throw Object.assign(new UnauthorizedError('invalid identity token', 'invalid_token'), {
        cause,
      });
    }
    if (claims.nonce !== request.nonce) {
      throw new UnauthorizedError('invalid identity token', 'invalid_token');
    }
    const verified = claims.email_verified === true || claims.email_verified === 'true';
    return {
      subject: claims.sub!,
      email: verified && typeof claims.email === 'string' ? claims.email.toLowerCase() : null,
      name: typeof claims.name === 'string' ? claims.name : null,
    };
  }

  private async fromGithub(request: SsoRequest): Promise<Identity> {
    const tokens = await this.requestJson(
      GITHUB_TOKEN_URL,
      this.tokenRequest(request, this.github),
    );
    if (!tokens.access_token) {
      throw new UnauthorizedError('sign-in was rejected', 'invalid_token');
    }
    const init: RequestInit = {
      headers: {
        authorization: `Bearer ${tokens.access_token}`,
        accept: 'application/vnd.github+json',
        'user-agent': 'jumpjob-backend',
      },
    };
    const user = await this.requestJson(`${GITHUB_API_URL}/user`, init);
    const emails: { email: string; primary: boolean; verified: boolean }[] = await this.requestJson(
      `${GITHUB_API_URL}/user/emails`,
      init,
    );
    const primary = emails.find((e) => e.primary && e.verified);
    return {
      subject: String(user.id),
      email: primary?.email.toLowerCase() ?? null,
      name: user.name ?? user.login ?? null,
    };
  }
}
