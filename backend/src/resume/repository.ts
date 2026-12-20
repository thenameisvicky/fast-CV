import { lt } from '../infrastructure/storage/helper';
import type { Changes, Database, Joined } from '../infrastructure/storage/types';
import type { ModelTable } from '../infrastructure/tables';
import type { Run, WireChanges, WireListItem, WireSavedMessage } from './types';

type WireRow = {
  id: string;
  createdAt: Date;
  resumeId: string | null;
  result: Run;
} & Omit<WireListItem, 'id' | 'created_at' | 'job_url'> & { jobUrl: string | null };

const WIRE_PARTS = {
  llm: { table: 'llmproviderdetails', column: 'wireId' },
  source: { table: 'pointcontactemaildetails', column: 'wireId' },
} as const;

const toRow = (wire: Joined<'wires', typeof WIRE_PARTS>): WireRow => {
  const result = wire.result as Run;
  return {
    id: wire.id,
    createdAt: wire.createdAt,
    resumeId: wire.resumeId,
    result,
    status: wire.status,
    title: result.jd?.title ?? null,
    company: result.jd?.company ?? null,
    mode: wire.llm.mode,
    provider: wire.llm.provider,
    model: wire.llm.model,
    jobUrl: wire.source.jobUrl,
    contact: wire.source.contact,
  };
};

export class ResumeRepository {
  constructor(private readonly db: Database) {}

  listModels(): Promise<ModelTable[]> {
    return this.db.find('models', { enabled: true }, { orderBy: [['label', 'asc']] });
  }

  async findModel(id: string): Promise<ModelTable | undefined> {
    return this.db.findOne('models', { id, enabled: true });
  }

  newId(): Promise<string> {
    return this.db.newId();
  }

  save(message: WireSavedMessage): Promise<void> {
    return this.db.transaction(async (tx) => {
      const inserted = await tx.createIfAbsent(
        'wires',
        {
          id: message.wireId,
          userId: message.userId,
          resumeId: message.resumeId,
          result: message.result,
        },
        'id',
      );
      if (!inserted) return;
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

  async list(userId: string, before?: string): Promise<WireRow[]> {
    const where = { userId, ...(before && { createdAt: lt(new Date(before)) }) };
    const wires = await this.db.findJoined('wires', WIRE_PARTS, where, {
      orderBy: [['createdAt', 'desc']],
      limit: 50,
    });
    return wires.map(toRow);
  }

  async find(userId: string, id: string): Promise<WireRow | undefined> {
    const [wire] = await this.db.findJoined('wires', WIRE_PARTS, { id, userId });
    return wire && toRow(wire);
  }

  async update(userId: string, id: string, changes: WireChanges): Promise<void> {
    const values: Changes<'wires'> = {};
    if (changes.result) values.result = changes.result;
    if (changes.status) values.status = changes.status;
    await this.db.update('wires', values, { id, userId });
  }

  delete(userId: string, id: string): Promise<number> {
    return this.db.delete('wires', { id, userId });
  }
}
