import type { BillingService } from '../billing/service';
import type { BuilderEngineService } from '../builderEngine/service';
import type { ResumeContent } from '../builderEngine/types';
import { ConflictError, NotFoundError, ValidationError } from '../infrastructure/http/types';
import type { Principal } from '../infrastructure/middleware/types';
import type { UserResumeTable } from '../infrastructure/tables';
import { seal } from './helper';
import type { SettingsRepository } from './repository';
import type { ResumeRequest, ResumeResponse, SettingsRequest, SettingsResponse } from './types';

const toResponse = (row: UserResumeTable): ResumeResponse => ({
  id: row.id,
  name: row.name,
  content: row.content as ResumeContent,
  is_template: row.userId === null,
  updated_at: row.updatedAt,
});

export class SettingsService {
  constructor(
    private readonly repository: SettingsRepository,
    private readonly billing: BillingService,
    private readonly builderEngine: BuilderEngineService,
    private readonly encryptionKey: Buffer,
  ) {}

  async getSettings(userId: string): Promise<SettingsResponse> {
    const row = await this.repository.findSettings(userId);
    return {
      default_provider: row?.defaultProvider ?? null,
      default_model: row?.defaultModel ?? null,
      local_llm_url: row?.localLlmUrl ?? null,
      saved_keys: Object.keys(row?.apiKeys ?? {}),
    };
  }

  async saveSettings(userId: string, input: SettingsRequest): Promise<SettingsResponse> {
    const current = await this.repository.findSettings(userId);
    const apiKeys = { ...current?.apiKeys };
    for (const [vendor, key] of Object.entries(input.api_keys ?? {})) {
      if (key) apiKeys[vendor] = seal(this.encryptionKey, key);
      else delete apiKeys[vendor];
    }
    const keep = <T>(next: T | undefined, old: T | undefined) =>
      next === undefined ? (old ?? null) : next;
    await this.repository.saveSettings(userId, {
      defaultProvider: keep(input.default_provider, current?.defaultProvider),
      defaultModel: keep(input.default_model, current?.defaultModel),
      localLlmUrl: keep(input.local_llm_url, current?.localLlmUrl),
      apiKeys,
    });
    return this.getSettings(userId);
  }

  async listResumes(userId: string): Promise<ResumeResponse[]> {
    return (await this.repository.listResumes(userId)).map(toResponse);
  }

  async getResume(userId: string, id: string): Promise<ResumeResponse> {
    const row = await this.repository.findResume(userId, id);
    if (!row) throw new NotFoundError('resume not found');
    return toResponse(row);
  }

  async createResume(user: Principal, input: ResumeRequest): Promise<ResumeResponse> {
    const limit = this.billing.resumeLimit(user);
    const row = await this.repository.createResume(user.id, input, limit);
    if (!row) {
      throw new ConflictError('variant_limit', `your plan allows ${limit} resume variants`);
    }
    return toResponse(row);
  }

  async updateResume(userId: string, id: string, input: ResumeRequest): Promise<ResumeResponse> {
    const row = await this.repository.updateResume(userId, id, input);
    if (!row) throw new NotFoundError('resume not found');
    return toResponse(row);
  }

  async deleteResume(userId: string, id: string): Promise<void> {
    if (!(await this.repository.deleteResume(userId, id))) {
      throw new NotFoundError('resume not found');
    }
  }

  async importResume(pdfBase64: string): Promise<ResumeContent> {
    const data = Buffer.from(pdfBase64, 'base64');
    if (data.subarray(0, 5).toString('latin1') !== '%PDF-') {
      throw new ValidationError('invalid import payload', { pdf_base64: 'not a PDF file' });
    }
    try {
      return await this.builderEngine.importPdf(data);
    } catch (cause) {
      throw Object.assign(new ValidationError('could not read this PDF'), { cause });
    }
  }
}
