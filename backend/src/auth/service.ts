import { createHash, createHmac, randomBytes } from 'node:crypto';
import argon2 from 'argon2';
import { SignJWT } from 'jose';
import type { BillingService } from '../billing/service';
import { ConflictError, UnauthorizedError } from '../infrastructure/http/types';
import type { Logger } from '../infrastructure/logger/logger';
import {
  DEFAULT_AUDIENCE,
  DEFAULT_ISSUER,
  DEFAULT_TOKEN_TTL_SECONDS,
} from '../infrastructure/middleware/constants';
import type { Principal } from '../infrastructure/middleware/types';
import { isUniqueViolation } from '../infrastructure/storage/postgres';
import { ARGON_OPTIONS, REFRESH_TOKEN_BYTES, REFRESH_TOKEN_DAYS } from './constants';
import type { AuthRepository, NewRefreshToken } from './repository';
import type {
  IdentityProviders,
  LoginRequest,
  MeResponse,
  SignupRequest,
  SsoRequest,
  TokenResponse,
} from './types';

export interface AuthConfig {
  nodeEnv: string;
  jwtSecret: Uint8Array;
  passwordPepper: string;
}

const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');
const invalidLogin = () =>
  new UnauthorizedError('invalid email or password', 'invalid_credentials');

export class AuthService {
  constructor(
    private readonly repository: AuthRepository,
    private readonly billing: BillingService,
    private readonly strategy: IdentityProviders,
    private readonly config: AuthConfig,
    private readonly logger: Logger,
  ) {}

  private peppered(password: string): string {
    const pepper = this.config.passwordPepper;
    return pepper ? createHmac('sha256', pepper).update(password).digest('base64') : password;
  }

  async signup(input: SignupRequest): Promise<TokenResponse> {
    const hash = await argon2.hash(this.peppered(input.password), ARGON_OPTIONS);
    try {
      const user = await this.repository.createUser(input.email, hash, input.full_name ?? null);
      return await this.startSession(user.id);
    } catch (err) {
      if (isUniqueViolation(err)) {
        throw new ConflictError('email_taken', 'email already registered');
      }
      throw err;
    }
  }

  async login(input: LoginRequest): Promise<TokenResponse> {
    const user = await this.repository.findByEmail(input.email);
    if (!user) throw invalidLogin();

    if (this.config.nodeEnv === 'development') {
      this.logger.warn(
        { userId: user.id },
        '[INTERNAL][AUTH][LOGIN] password check skipped in development',
      );
    } else if (
      !user.passwordHash ||
      !(await argon2.verify(user.passwordHash, this.peppered(input.password)))
    ) {
      throw invalidLogin();
    }
    return this.startSession(user.id);
  }

  async sso(input: SsoRequest): Promise<TokenResponse> {
    const identity = await this.strategy.exchange(input);
    const user = await this.repository.upsertSocialUser(input.provider, identity);
    if (identity.email) {
      const outcome = await this.billing.grantTrial(user.id);
      if (outcome === 'budget_exhausted') {
        this.logger.warn({ userId: user.id }, '[INTERNAL][AUTH][SSO] daily trial budget used up');
      }
    }
    return this.startSession(user.id);
  }

  private newRefreshToken(): { token: string; stored: NewRefreshToken } {
    const token = randomBytes(REFRESH_TOKEN_BYTES).toString('base64url');
    const expiresAt = new Date(Date.now() + REFRESH_TOKEN_DAYS * 24 * 60 * 60 * 1000);
    return { token, stored: { tokenHash: hashToken(token), expiresAt } };
  }

  private async tokenResponse(userId: string, refreshToken: string): Promise<TokenResponse> {
    const now = Math.floor(Date.now() / 1000);
    const expires = now + DEFAULT_TOKEN_TTL_SECONDS;
    const accessToken = await new SignJWT()
      .setProtectedHeader({ alg: 'HS256' })
      .setSubject(userId)
      .setIssuer(DEFAULT_ISSUER)
      .setAudience(DEFAULT_AUDIENCE)
      .setIssuedAt(now)
      .setExpirationTime(expires)
      .sign(this.config.jwtSecret);
    return {
      access_token: accessToken,
      refresh_token: refreshToken,
      token_type: 'Bearer',
      expires_at: new Date(expires * 1000),
      user_id: userId,
    };
  }

  private async startSession(userId: string): Promise<TokenResponse> {
    const { token, stored } = this.newRefreshToken();
    await this.repository.insertRefreshToken(userId, stored);
    return this.tokenResponse(userId, token);
  }

  async refresh(refreshToken: string): Promise<TokenResponse> {
    const next = this.newRefreshToken();
    const rotation = await this.repository.rotateRefreshToken(hashToken(refreshToken), next.stored);
    if (rotation === 'reused') {
      this.logger.warn('[INTERNAL][AUTH][REFRESH] revoked token presented, all sessions ended');
    }
    if (typeof rotation === 'string') {
      throw new UnauthorizedError('session expired, sign in again', 'invalid_token');
    }
    return this.tokenResponse(rotation.userId, next.token);
  }

  logout(refreshToken: string): Promise<void> {
    return this.repository.revokeRefreshToken(hashToken(refreshToken));
  }

  clientIds() {
    return this.strategy.publicClientIds();
  }

  /** Used by the authentication middleware. */
  loadPrincipal = async (userId: string): Promise<Principal | null> => {
    const user = await this.repository.findById(userId);
    if (!user) return null;
    const [subscription, flags] = await Promise.all([
      this.billing.getSubscription(userId),
      this.repository.findFlags(userId),
    ]);
    return { id: user.id, email: user.email ?? '', ...subscription, flags };
  };

  /** Lets other modules ask whether the account proved its email. */
  async isEmailVerified(userId: string): Promise<boolean> {
    return (await this.repository.findById(userId))?.emailVerified ?? false;
  }

  async me(principal: Principal): Promise<MeResponse> {
    const user = await this.repository.findById(principal.id);
    if (!user) throw new UnauthorizedError();
    const credits = await this.billing.creditsSummary(principal.id, principal);
    return {
      user_id: user.id,
      email: user.email ?? '',
      full_name: user.displayName,
      plan: principal.plan,
      status: principal.status,
      is_paid: this.billing.isPaid(principal),
      credits_left: credits.creditsLeft,
      resets_on: credits.resetsOn,
      flags: principal.flags,
    };
  }
}
