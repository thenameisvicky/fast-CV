import type { Postgres } from '../infrastructure/storage/postgres';
import type {
  AuthIdentityTable,
  FeatureFlagTable,
  RefreshTokenTable,
  UserDetailsTable,
} from '../infrastructure/tables';
import type { Identity, SocialProvider } from './types';

export interface NewRefreshToken {
  tokenHash: string;
  expiresAt: Date;
}

export type Rotation = { userId: string } | 'invalid' | 'reused';

export class AuthRepository {
  constructor(private readonly db: Postgres) {}

  async findByEmail(email: string): Promise<UserDetailsTable | undefined> {
    return (await this.db.find<UserDetailsTable>('userdetails', 'email = $1', [email]))[0];
  }

  async findById(id: string): Promise<UserDetailsTable | undefined> {
    return (await this.db.find<UserDetailsTable>('userdetails', 'id = $1', [id]))[0];
  }

  createUser(email: string, passwordHash: string, displayName: string | null) {
    return this.db.create<UserDetailsTable>('userdetails', { email, passwordHash, displayName });
  }

  async findFlags(userId: string): Promise<Record<string, boolean>> {
    const rows = await this.db.find<FeatureFlagTable>('feature_flags', 'user_id = $1', [userId]);
    return Object.fromEntries(rows.map((r) => [r.key, r.enabled]));
  }

  upsertSocialUser(provider: SocialProvider, identity: Identity): Promise<UserDetailsTable> {
    return this.db.transaction(async (tx) => {
      const [link] = await tx.find<AuthIdentityTable>(
        'auth_identities',
        'provider = $1 AND provider_subject = $2',
        [provider, identity.subject],
      );
      if (link) {
        const [user] = await tx.find<UserDetailsTable>('userdetails', 'id = $1', [link.userId]);
        return user!;
      }

      let user: UserDetailsTable | undefined;
      if (identity.email) {
        [user] = await tx.find<UserDetailsTable>('userdetails', 'email = $1', [identity.email]);
        if (user && !user.emailVerified) {
          [user] = await tx.update<UserDetailsTable>(
            'userdetails',
            { passwordHash: null, emailVerified: true },
            'id = $1',
            [user.id],
          );
          await tx.query(
            `UPDATE refresh_tokens SET revoked_at = now(), updated_at = now()
             WHERE user_id = $1 AND revoked_at IS NULL`,
            [user!.id],
          );
        }
      }
      user ??= await tx.create<UserDetailsTable>('userdetails', {
        email: identity.email,
        emailVerified: identity.email !== null,
        displayName: identity.name,
      });
      await tx.create('auth_identities', {
        userId: user.id,
        provider,
        providerSubject: identity.subject,
      });
      return user;
    });
  }

  async insertRefreshToken(userId: string, token: NewRefreshToken): Promise<void> {
    await this.db.create('refresh_tokens', { userId, ...token });
  }

  rotateRefreshToken(tokenHash: string, next: NewRefreshToken): Promise<Rotation> {
    return this.db.transaction(async (tx) => {
      const [current] = await tx.query<RefreshTokenTable>(
        'SELECT * FROM refresh_tokens WHERE token_hash = $1 AND is_active FOR UPDATE',
        [tokenHash],
      );
      if (!current) return 'invalid';
      if (current.revokedAt) {
        await tx.query(
          `UPDATE refresh_tokens SET revoked_at = now(), updated_at = now()
           WHERE user_id = $1 AND revoked_at IS NULL`,
          [current.userId],
        );
        return 'reused';
      }
      if (current.expiresAt.getTime() <= Date.now()) return 'invalid';
      const replacement = await tx.create<RefreshTokenTable>('refresh_tokens', {
        userId: current.userId,
        ...next,
      });
      await tx.update(
        'refresh_tokens',
        { revokedAt: new Date(), replacedBy: replacement.id },
        'id = $1',
        [current.id],
      );
      return { userId: current.userId };
    });
  }

  async revokeRefreshToken(tokenHash: string): Promise<void> {
    await this.db.update(
      'refresh_tokens',
      { revokedAt: new Date() },
      'token_hash = $1 AND revoked_at IS NULL',
      [tokenHash],
    );
  }
}
