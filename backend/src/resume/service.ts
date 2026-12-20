import type { AuthService } from '../auth/service';
import type { BillingService } from '../billing/service';
import type { BuilderEngineService } from '../builderEngine/service';
import type { ResumeContent } from '../builderEngine/types';
import { NotFoundError, UnavailableError } from '../infrastructure/http/types';
import type { Logger } from '../infrastructure/logger/logger';
import type { Principal } from '../infrastructure/middleware/types';
import type { MessageConsumer, MessageProducer } from '../infrastructure/queue/types';
import type { SettingsService } from '../settings/service';
import { MAX_TOKENS, SYSTEM_PROMPT, WIRE_SAVED_QUEUE } from './constants';
import { assemble } from './helper';
import type { ResumeRepository } from './repository';
import type {
  LlmClient,
  ManagedRequest,
  ManagedResponse,
  ModelResponse,
  RenderRequest,
  RenderResponse,
  Run,
  SaveRequest,
  WireChanges,
  WireListItem,
  WireResponse,
  WireSavedMessage,
} from './types';

export interface ResumeServiceDeps {
  repository: ResumeRepository;
  auth: AuthService;
  billing: BillingService;
  settings: SettingsService;
  builderEngine: BuilderEngineService;
  llm: LlmClient;
  producer: MessageProducer;
  consumer: MessageConsumer;
  managedEnabled: boolean;
  logger: Logger;
}

export class ResumeService {
  constructor(private readonly deps: ResumeServiceDeps) {}

  /** Own key and Local results get the same honesty check and gap list as Managed ones. */
  private check(run: Run, source: ResumeContent): Run {
    const checked: Run = this.deps.builderEngine.verify(run, source);
    const keywords = checked.jd?.keywords;
    if (Array.isArray(keywords)) {
      const named = keywords.filter((k) => typeof k === 'string').slice(0, 25);
      checked.gaps = this.deps.builderEngine.findGaps(source, named);
    }
    return checked;
  }

  async listModels(): Promise<ModelResponse[]> {
    return (await this.deps.repository.listModels()).map((m) => ({
      id: m.id,
      provider: m.provider,
      model: m.modelId,
      label: m.label,
      credit_multiplier: m.creditMultiplier,
    }));
  }

  async managed(user: Principal, input: ManagedRequest): Promise<ManagedResponse> {
    const { billing, repository, builderEngine } = this.deps;
    if (!this.deps.managedEnabled) {
      throw new UnavailableError('managed AI is temporarily off');
    }
    const resume = await this.deps.settings.getResume(user.id, input.resume_id);
    const model = await repository.findModel(input.model_id);
    if (!model) throw new NotFoundError('model not found');

    const reservation = await billing.reserve(
      user.id,
      user,
      model.modelId,
      model.creditMultiplier,
      await this.deps.auth.isEmailVerified(user.id),
    );

    let run: Run;
    try {
      const reply = await this.deps.llm.complete({
        vendor: model.provider,
        model: model.modelId,
        system: SYSTEM_PROMPT,
        user: `SOURCE resume:\n${JSON.stringify(resume.content)}\n\nJOB posting:\n${input.job_description}`,
        maxTokens: MAX_TOKENS,
      });
      // Tokens are paid for even when the reply turns out to be unusable.
      await billing.settle(reservation, {
        inputTokens: reply.inputTokens,
        outputTokens: reply.outputTokens,
        costUsd:
          (reply.inputTokens * Number(model.priceInPerMtok) +
            reply.outputTokens * Number(model.priceOutPerMtok)) /
          1_000_000,
      });
      const assembled = assemble(resume.content, reply.text);
      run = builderEngine.verify(assembled, resume.content);
      run.gaps = builderEngine.findGaps(resume.content, assembled.jd!.keywords);
    } catch (err) {
      await billing.refund(reservation);
      throw err;
    }

    await this.publish({
      wireId: reservation.wireId,
      userId: user.id,
      resumeId: resume.id,
      jobUrl: input.job_url ?? null,
      contact: input.contact ?? null,
      provider: model.provider,
      model: model.modelId,
      mode: 'managed',
      result: run,
    });
    const credits = await billing.creditsSummary(user.id, user);
    return { wire_id: reservation.wireId, result: run, credits_left: credits.creditsLeft };
  }

  /** The user already has their result, so a queue outage is logged and not returned. */
  private async publish(message: WireSavedMessage): Promise<void> {
    try {
      await this.deps.producer.publish(WIRE_SAVED_QUEUE, message);
    } catch (err) {
      this.deps.logger.error(
        { err, wireId: message.wireId },
        '[INTERNAL][RESUME][PUBLISH] result not queued for saving',
      );
    }
  }

  /** Own key and Local results: checked against the resume, then queued. */
  async save(user: Principal, input: SaveRequest): Promise<{ wire_id: string }> {
    const resume = await this.deps.settings.getResume(user.id, input.resume_id);
    const wireId = await this.deps.repository.newId();
    await this.deps.producer.publish(WIRE_SAVED_QUEUE, {
      wireId,
      userId: user.id,
      resumeId: resume.id,
      jobUrl: input.job_url ?? null,
      contact: input.contact ?? null,
      provider: input.provider,
      model: input.model,
      mode: input.mode,
      result: this.check(input.result, resume.content),
    } satisfies WireSavedMessage);
    return { wire_id: wireId };
  }

  startConsumers(): Promise<void> {
    return this.deps.consumer.consume(WIRE_SAVED_QUEUE, (message) =>
      this.deps.repository.save(message as WireSavedMessage),
    );
  }

  /** Preview of a run, checked against its source resume when one is named. */
  async render(userId: string, input: RenderRequest): Promise<RenderResponse> {
    let run = input.run;
    if (input.resume_id) {
      const resume = await this.deps.settings.getResume(userId, input.resume_id);
      run = this.check(run, resume.content);
    }
    return { ...this.deps.builderEngine.previewParts(run, input.editable, input.font_base), run };
  }

  pdf(run: Run): Promise<Buffer> {
    return this.deps.builderEngine.pdf(run);
  }

  private async findRow(userId: string, id: string) {
    const row = await this.deps.repository.find(userId, id);
    if (!row) throw new NotFoundError('saved result not found');
    return row;
  }

  async list(userId: string, before?: string): Promise<WireListItem[]> {
    return (await this.deps.repository.list(userId, before)).map(
      ({ createdAt, jobUrl, resumeId: _, result: __, ...rest }) => ({
        ...rest,
        created_at: createdAt,
        job_url: jobUrl,
      }),
    );
  }

  async get(userId: string, id: string): Promise<WireResponse> {
    const { createdAt, jobUrl, resumeId, ...rest } = await this.findRow(userId, id);
    return { ...rest, created_at: createdAt, job_url: jobUrl, resume_id: resumeId };
  }

  /** A hand edit is kept, but flagged if the resume cannot support it. */
  private async recheck(userId: string, resumeId: string | null, result: Run): Promise<Run> {
    if (!resumeId) return result;
    const resume = await this.deps.settings.getResume(userId, resumeId).catch((err) => {
      if (err instanceof NotFoundError) return null; // the resume was deleted since
      throw err;
    });
    if (!resume) return result;
    const report = this.deps.builderEngine.verify(result, resume.content).verification;
    return { ...result, verification: report };
  }

  async update(userId: string, id: string, changes: WireChanges): Promise<WireResponse> {
    const row = await this.findRow(userId, id);
    const result = changes.result && (await this.recheck(userId, row.resumeId, changes.result));
    await this.deps.repository.update(userId, id, { result, status: changes.status });
    return this.get(userId, id);
  }

  async delete(userId: string, id: string): Promise<void> {
    if (!(await this.deps.repository.delete(userId, id))) {
      throw new NotFoundError('saved result not found');
    }
  }

  async pdfById(userId: string, id: string): Promise<Buffer> {
    return this.pdf((await this.findRow(userId, id)).result);
  }
}
