import type { Database } from '../infrastructure/storage/types';
import type { UserResumeTable, UserSettingsTable } from '../infrastructure/tables';
import type { ResumeRequest } from './types';

export class SettingsRepository {
  constructor(private readonly db: Database) {}

  async findSettings(userId: string): Promise<UserSettingsTable | undefined> {
    return this.db.findOne('usersettingsdetails', { userId });
  }

  async saveSettings(userId: string, row: Partial<UserSettingsTable>): Promise<void> {
    await this.db.upsert('usersettingsdetails', { ...row, userId }, 'userId');
  }

  listResumes(userId: string): Promise<UserResumeTable[]> {
    return this.db.find('userresumedetails', [{ userId }, { userId: null }], {
      orderBy: [
        ['userId', 'asc'],
        ['updatedAt', 'desc'],
      ],
    });
  }

  async findResume(userId: string, id: string): Promise<UserResumeTable | undefined> {
    return this.db.findOne('userresumedetails', [
      { id, userId },
      { id, userId: null },
    ]);
  }

  createResume(userId: string, input: ResumeRequest, limit: number) {
    return this.db.transaction(async (tx) => {
      await tx.findOne('userdetails', { id: userId }, { forUpdate: true });
      if ((await tx.count('userresumedetails', { userId })) >= limit) return null;
      return tx.create('userresumedetails', { userId, name: input.name, content: input.content });
    });
  }

  async updateResume(userId: string, id: string, input: ResumeRequest) {
    const rows = await this.db.update(
      'userresumedetails',
      { name: input.name, content: input.content },
      { id, userId },
    );
    return rows[0];
  }

  deleteResume(userId: string, id: string): Promise<number> {
    return this.db.delete('userresumedetails', { id, userId });
  }
}
