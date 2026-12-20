import type { Request } from 'express';
import { z } from 'zod';
import { resumeContent } from '../builderEngine/validator';
import { validate } from '../infrastructure/http/responseHandler';
import { MAX_RESUME_CHARS } from './constants';
import type { ImportRequest, ResumeIdRequest, ResumeRequest, SettingsRequest } from './types';

const id = z.object({ id: z.uuid('invalid id') });
const resume = z.object({
  name: z.string().trim().min(1, 'name is required').max(100),
  content: resumeContent.refine((c) => JSON.stringify(c).length <= MAX_RESUME_CHARS, {
    message: `resume must be at most ${MAX_RESUME_CHARS} characters`,
  }),
});
const key = z.string().min(8).max(400).nullable().optional();

export class SettingsValidator {
  settings = (req: Request): SettingsRequest =>
    validate(
      z.object({
        default_provider: z
          .enum(['managed', 'local', 'gemini', 'openai', 'anthropic'])
          .nullable()
          .optional(),
        default_model: z.string().max(100).nullable().optional(),
        local_llm_url: z
          .url({ protocol: /^https?$/ })
          .max(300)
          .nullable()
          .optional(),
        api_keys: z.strictObject({ anthropic: key, openai: key, gemini: key }).optional(),
      }),
      req.body,
      'invalid settings payload',
    );

  resume = (req: Request): ResumeRequest => validate(resume, req.body, 'invalid resume payload');

  resumeById = (req: Request): ResumeIdRequest => validate(id, req.params, 'invalid resume id');

  updateResume = (req: Request): ResumeIdRequest & ResumeRequest => ({
    ...this.resumeById(req),
    ...this.resume(req),
  });

  importPdf = (req: Request): ImportRequest =>
    validate(
      z.object({ pdf_base64: z.base64('must be base64').min(8) }),
      req.body,
      'invalid import payload',
    );

  none = (_req: Request): void => undefined;
}
