import type { Postgres } from '../infrastructure/storage/postgres';
import type { UserResumeTable, UserSettingsTable } from '../infrastructure/tables';
import type { ResumeRequest } from './types';

export class SettingsRepository {
  constructor(private readonly db: Postgres) {}

  async findSettings(userId: string): Promise<UserSettingsTable | undefined> {
    const rows = await this.db.find<UserSettingsTable>('usersettingsdetails', 'user_id = $1', [
      userId,
    ]);
    return rows[0];
  }

  async saveSettings(userId: string, row: Partial<UserSettingsTable>): Promise<void> {
    await this.db.query(
      `INSERT INTO usersettingsdetails (user_id, default_provider, default_model, local_llm_url, api_keys)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (user_id) DO UPDATE SET default_provider = $2, default_model = $3,
         local_llm_url = $4, api_keys = $5, updated_at = now()`,
      [userId, row.defaultProvider, row.defaultModel, row.localLlmUrl, JSON.stringify(row.apiKeys)],
    );
  }

  listResumes(userId: string): Promise<UserResumeTable[]> {
    return this.db.find<UserResumeTable>(
      'userresumedetails',
      'user_id = $1 OR user_id IS NULL',
      [userId],
      'user_id NULLS LAST, updated_at DESC',
    );
  }

  async findResume(userId: string, id: string): Promise<UserResumeTable | undefined> {
    const rows = await this.db.find<UserResumeTable>(
      'userresumedetails',
      'id = $1 AND (user_id = $2 OR user_id IS NULL)',
      [id, userId],
    );
    return rows[0];
  }

  createResume(userId: string, input: ResumeRequest, limit: number) {
    return this.db.transaction(async (tx) => {
      await tx.query('SELECT id FROM userdetails WHERE id = $1 FOR UPDATE', [userId]);
      const owned = await tx.find('userresumedetails', 'user_id = $1', [userId]);
      if (owned.length >= limit) return null;
      return tx.create<UserResumeTable>('userresumedetails', {
        userId,
        name: input.name,
        content: JSON.stringify(input.content),
      });
    });
  }

  async updateResume(userId: string, id: string, input: ResumeRequest) {
    const rows = await this.db.update<UserResumeTable>(
      'userresumedetails',
      { name: input.name, content: JSON.stringify(input.content) },
      'id = $1 AND user_id = $2',
      [id, userId],
    );
    return rows[0];
  }

  deleteResume(userId: string, id: string): Promise<number> {
    return this.db.delete('userresumedetails', 'id = $1 AND user_id = $2', [id, userId]);
  }
}
