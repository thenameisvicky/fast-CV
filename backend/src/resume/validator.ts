import type { Request } from 'express';
import { z } from 'zod';
import { resumeContent } from '../builderEngine/validator';
import { validate } from '../infrastructure/http/responseHandler';
import { MAX_JOB_DESCRIPTION_CHARS, WIRE_STATUSES } from './constants';
import type {
  ListRequest,
  ManagedRequest,
  PdfRequest,
  RenderRequest,
  SaveRequest,
  UpdateWireRequest,
  WireIdRequest,
} from './types';

const run = resumeContent;
const jobUrl = z
  .url({ protocol: /^https?$/ })
  .max(2000)
  .optional();
const contact = z.string().trim().max(320).optional();
const id = z.object({ id: z.uuid('invalid id') });

// Every schema here is strict about shape: none of them has a field for an API key or a prompt.
export class ResumeValidator {
  managed = (req: Request): ManagedRequest =>
    validate(
      z.object({
        resume_id: z.uuid('invalid id'),
        job_description: z
          .string()
          .trim()
          .min(80, 'job description is too short to work with')
          .max(
            MAX_JOB_DESCRIPTION_CHARS,
            `job description must be at most ${MAX_JOB_DESCRIPTION_CHARS} characters`,
          ),
        model_id: z.uuid('invalid id'),
        job_url: jobUrl,
        contact,
      }),
      req.body,
      'invalid wire payload',
    );

  save = (req: Request): SaveRequest =>
    validate(
      z.object({
        resume_id: z.uuid('invalid id'),
        job_url: jobUrl,
        contact,
        provider: z.string().min(1).max(50),
        model: z.string().min(1).max(100),
        mode: z.enum(['byo', 'local']),
        result: run,
      }),
      req.body,
      'invalid save payload',
    );

  render = (req: Request): RenderRequest =>
    validate(
      z.object({
        resume_id: z.uuid('invalid id').optional(),
        run,
        editable: z.boolean().default(false),
        // goes into a CSS url(), so it is limited to plain URL characters
        font_base: z
          .string()
          .max(200)
          .regex(/^[\w:./-]+$/)
          .default('data'),
      }),
      req.body,
      'invalid render payload',
    );

  pdf = (req: Request): PdfRequest => validate(z.object({ run }), req.body, 'invalid pdf payload');

  list = (req: Request): ListRequest =>
    validate(
      z.object({ before: z.iso.datetime({ offset: true }).optional() }),
      req.query,
      'invalid query',
    );

  byId = (req: Request): WireIdRequest => validate(id, req.params, 'invalid id');

  update = (req: Request): UpdateWireRequest => ({
    ...this.byId(req),
    ...validate(
      z
        .object({ result: run.optional(), status: z.enum(WIRE_STATUSES).optional() })
        .refine((v) => v.result || v.status, 'send a result or a status'),
      req.body,
      'invalid update payload',
    ),
  });

  none = (_req: Request): void => undefined;
}
