import { z } from 'zod';
import { toPlanKey } from './plans';

// Shapes of the backend's responses. Resume content is loose: unknown fields are kept,
// so saving an edited document never loses any of it.

/** free, go or pro; the old 'managed' plan reads as go. */
const plan = z.string().nullish().transform(toPlanKey);
const billingPeriod = z.enum(['monthly', 'quarterly', 'yearly']).catch('monthly');

export const STATUSES = ['saved', 'applied', 'interview', 'offer', 'rejected'] as const;
export const STATUS_LABELS = {
  saved: 'Saved',
  applied: 'Applied',
  interview: 'Interview',
  offer: 'Offer',
  rejected: 'Rejected',
} as const;
export const MODE_LABELS = { managed: 'Managed', byo: 'Own key', local: 'Local' } as const;
export const MAX_JOB_CHARS = 20_000;
export const MIN_JOB_CHARS = 80;

const bullet = z.looseObject({ id: z.string(), text: z.string() });

export const resumeContent = z.looseObject({
  name: z.string(),
  contacts: z
    .array(z.looseObject({ label: z.string(), url: z.string().nullish() }))
    .optional(),
  summary: z
    .looseObject({ id: z.string(), text: z.string(), sectionTitle: z.string().optional() })
    .nullish(),
  experience: z
    .array(
      z.looseObject({
        id: z.string(),
        org: z.string(),
        role: z.string(),
        dates: z.string(),
        location: z.string().default(''),
        bullets: z.array(bullet).default([]),
      }),
    )
    .optional(),
  projects: z
    .array(
      z.looseObject({
        id: z.string(),
        name: z.string(),
        stack: z.string().default(''),
        bullets: z.array(bullet).default([]),
      }),
    )
    .optional(),
  skills: z
    .array(z.looseObject({ id: z.string(), label: z.string(), items: z.array(z.string()) }))
    .optional(),
  education: z
    .array(
      z.looseObject({
        id: z.string(),
        school: z.string(),
        degree: z.string(),
        dates: z.string(),
        location: z.string().default(''),
      }),
    )
    .optional(),
});

export const run = resumeContent.extend({
  jd: z
    .looseObject({
      title: z.string().nullable(),
      company: z.string().nullable(),
      keywords: z.array(z.string()),
    })
    .optional(),
  gaps: z.array(z.string()).optional(),
  verification: z
    .looseObject({
      rejected: z.array(z.unknown()),
      flagged: z.array(z.unknown()),
      checked: z.number(),
    })
    .optional(),
});

export const tokens = z.object({
  access_token: z.string(),
  /** absent when the server keeps it in a cookie */
  refresh_token: z.string().optional(),
  user_id: z.string(),
});

export const me = z.object({
  email: z.string(),
  full_name: z.string().nullable(),
  plan,
  is_paid: z.boolean(),
  credits_left: z.number(),
  resets_on: z.string().nullable(),
});

export const provider = z.enum(['managed', 'local', 'gemini', 'openai', 'anthropic']);

export const settings = z.object({
  default_provider: provider.nullable(),
  default_model: z.string().nullable(),
  local_llm_url: z.string().nullable(),
});

export const resume = z.object({
  id: z.string(),
  name: z.string(),
  content: resumeContent,
  is_template: z.boolean(),
  updated_at: z.string(),
});

export const model = z.object({
  id: z.string(),
  label: z.string(),
  credit_multiplier: z.number(),
});

export const wireItem = z.object({
  id: z.string(),
  created_at: z.string(),
  title: z.string().nullable(),
  company: z.string().nullable(),
  mode: z.enum(['managed', 'byo', 'local']),
  provider: z.string(),
  model: z.string(),
  job_url: z.string().nullable(),
  contact: z.string().nullable(),
  status: z.enum(STATUSES),
});

export const wire = wireItem.extend({ resume_id: z.string().nullable(), result: run });

export const billing = z.object({
  plan,
  billing_period: billingPeriod,
  is_paid: z.boolean(),
  credits_left: z.number(),
  resets_on: z.string().nullable(),
  period_end: z.string().nullable(),
  usage: z.array(
    z.object({
      id: z.string(),
      model: z.string(),
      credits_spent: z.number(),
      created_at: z.string(),
    }),
  ),
});

export type Status = (typeof STATUSES)[number];
export type Provider = z.infer<typeof provider>;
export type ResumeContent = z.infer<typeof resumeContent>;
export type Run = z.infer<typeof run>;
export type Tokens = z.infer<typeof tokens>;
export type Me = z.infer<typeof me>;
export type Settings = z.infer<typeof settings>;
export type Resume = z.infer<typeof resume>;
export type Model = z.infer<typeof model>;
export type WireItem = z.infer<typeof wireItem>;
export type Wire = z.infer<typeof wire>;
export type Billing = z.infer<typeof billing>;
