import { z } from 'zod';

// The renderer escapes text but puts ids and links inside HTML attributes, and the PDF is
// printed by a browser on the server, so both are restricted here.
const id = z.string().regex(/^[\w:.-]{1,60}$/, 'invalid id');
const url = z
  .string()
  .max(500)
  .regex(/^((https?:\/\/|mailto:|tel:)[^\s"'<>`]*)?$/i, 'must be an http, mailto or tel link');
const text = z.string().max(4000);

const bullet = z.looseObject({ id, from: id.optional(), text });

export const resumeContent = z.looseObject({
  name: z.string().trim().min(1, 'name is required').max(200),
  contacts: z
    .array(z.looseObject({ label: text, url: url.optional().nullable() }))
    .max(20)
    .optional(),
  summary: z.looseObject({ id, text }).nullable().optional(),
  experience: z
    .array(
      z.looseObject({
        id,
        org: text,
        role: text,
        dates: text,
        location: text.default(''),
        bullets: z.array(bullet).max(40).default([]),
      }),
    )
    .max(30)
    .optional(),
  projects: z
    .array(
      z.looseObject({
        id,
        name: text,
        stack: text.default(''),
        bullets: z.array(bullet).max(40).default([]),
      }),
    )
    .max(30)
    .optional(),
  skills: z
    .array(z.looseObject({ id, label: text, items: z.array(text).max(80) }))
    .max(30)
    .optional(),
  education: z
    .array(
      z.looseObject({
        id,
        school: text,
        degree: text,
        dates: text,
        location: text.default(''),
      }),
    )
    .max(20)
    .optional(),
});
