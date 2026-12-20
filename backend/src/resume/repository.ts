import type { Postgres } from '../infrastructure/storage/postgres';
import type { ModelTable } from '../infrastructure/tables';
import type { Run, WireChanges, WireListItem, WireSavedMessage } from './types';

type WireRow = {
  id: string;
  createdAt: Date;
  resumeId: string | null;
  result: Run;
} & Omit<WireListItem, 'id' | 'created_at' | 'job_url'> & { jobUrl: string | null };

const WIRE_SELECT = `
  SELECT w.id, w.created_at, w.resume_id, w.result, w.status, w.result->'jd'->>'title' AS title,
         w.result->'jd'->>'company' AS company, p.mode, p.provider, p.model, c.job_url, c.contact
  FROM wires w
  JOIN llmproviderdetails p ON p.wire_id = w.id AND p.is_active
  JOIN pointcontactemaildetails c ON c.wire_id = w.id AND c.is_active
  WHERE w.is_active AND w.user_id = $1`;

export class ResumeRepository {
  constructor(private readonly db: Postgres) {}

  listModels(): Promise<ModelTable[]> {
    return this.db.find<ModelTable>('models', 'enabled', [], 'label');
  }

  async findModel(id: string): Promise<ModelTable | undefined> {
    return (await this.db.find<ModelTable>('models', 'id = $1 AND enabled', [id]))[0];
  }

  /** Postgres issues the id before the wire exists, so a retried message stays idempotent. */
  async newId(): Promise<string> {
    const [row] = await this.db.query<{ id: string }>('SELECT gen_random_uuid() AS id');
    return row!.id;
  }

  /** A message delivered twice writes once. */
  save(message: WireSavedMessage): Promise<void> {
    return this.db.transaction(async (tx) => {
      const inserted = await tx.query(
        `INSERT INTO wires (id, user_id, resume_id, result) VALUES ($1, $2, $3, $4)
         ON CONFLICT (id) DO NOTHING RETURNING id`,
        [message.wireId, message.userId, message.resumeId, JSON.stringify(message.result)],
      );
      if (!inserted.length) return;
      await tx.create('llmproviderdetails', {
        wireId: message.wireId,
        provider: message.provider,
        model: message.model,
        mode: message.mode,
      });
      await tx.create('pointcontactemaildetails', {
        wireId: message.wireId,
        resumeId: message.resumeId,
        contact: message.contact,
        jobUrl: message.jobUrl,
      });
    });
  }

  list(userId: string, before?: string): Promise<WireRow[]> {
    return this.db.query<WireRow>(
      `${WIRE_SELECT} AND ($2::timestamptz IS NULL OR w.created_at < $2)
       ORDER BY w.created_at DESC LIMIT 50`,
      [userId, before ?? null],
    );
  }

  async find(userId: string, id: string): Promise<WireRow | undefined> {
    return (await this.db.query<WireRow>(`${WIRE_SELECT} AND w.id = $2`, [userId, id]))[0];
  }

  async update(userId: string, id: string, changes: WireChanges): Promise<void> {
    const values: Record<string, unknown> = {};
    if (changes.result) values.result = JSON.stringify(changes.result);
    if (changes.status) values.status = changes.status;
    await this.db.update('wires', values, 'id = $1 AND user_id = $2', [id, userId]);
  }

  delete(userId: string, id: string): Promise<number> {
    return this.db.delete('wires', 'id = $1 AND user_id = $2', [id, userId]);
  }
}
