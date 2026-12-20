import type { Database, Transaction } from '../infrastructure/storage/types';
import type { UserDetailsTable } from '../infrastructure/tables';
import type { Identity, SocialProvider } from './types';

export interface NewRefreshToken {
  tokenHash: string;
  expiresAt: Date;
}

export type Rotation = { userId: string } | 'invalid' | 'reused';

export class AuthRepository {
  constructor(private readonly db: Database) {}

  async findByEmail(email: string): Promise<UserDetailsTable | undefined> {
    return this.db.findOne('userdetails', { email });
  }

  async findById(id: string): Promise<UserDetailsTable | undefined> {
    return this.db.findOne('userdetails', { id });
  }

  createUser(email: string, passwordHash: string, displayName: string | null) {
    return this.db.create('userdetails', { email, passwordHash, displayName });
  }

  async findFlags(userId: string): Promise<Record<string, boolean>> {
    const rows = await this.db.find('feature_flags', { userId });
    return Object.fromEntries(rows.map((r) => [r.key, r.enabled]));
  }

  upsertSocialUser(provider: SocialProvider, identity: Identity): Promise<UserDetailsTable> {
    return this.db.transaction(async (tx) => {
      const link = await tx.findOne('auth_identities', {
        provider,
        providerSubject: identity.subject,
      });
      if (link) {
        return (await tx.findOne('userdetails', { id: link.userId }))!;
      }

      let user: UserDetailsTable | undefined;
      if (identity.email) {
        user = await tx.findOne('userdetails', { email: identity.email });
        if (user && !user.emailVerified) {
          [user] = await tx.update(
            'userdetails',
            { passwordHash: null, emailVerified: true },
            { id: user.id },
          );
          await this.revokeAll(tx, user!.id);
        }
      }
      user ??= await tx.create('userdetails', {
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
      const current = await tx.findOne('refresh_tokens', { tokenHash }, { forUpdate: true });
      if (!current) return 'invalid';
      if (current.revokedAt) {
        await this.revokeAll(tx, current.userId);
        return 'reused';
      }
      if (current.expiresAt.getTime() <= Date.now()) return 'invalid';
      const replacement = await tx.create('refresh_tokens', {
        userId: current.userId,
        ...next,
      });
      await tx.update(
        'refresh_tokens',
        { revokedAt: new Date(), replacedBy: replacement.id },
        { id: current.id },
      );
      return { userId: current.userId };
    });
  }

  async revokeRefreshToken(tokenHash: string): Promise<void> {
    await this.db.update(
      'refresh_tokens',
      { revokedAt: new Date() },
      { tokenHash, revokedAt: null },
    );
  }

  private async revokeAll(tx: Transaction, userId: string): Promise<void> {
    await tx.update('refresh_tokens', { revokedAt: new Date() }, { userId, revokedAt: null });
  }
}
