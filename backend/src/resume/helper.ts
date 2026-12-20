import type { ResumeContent } from '../builderEngine/types';
import { AppError } from '../infrastructure/http/types';
import type { Run } from './types';

const unusable = () => new AppError(502, 'model_error', 'the model did not return a usable result');

/** Applies the model's changes to the user's own resume; anything it omitted stays as it was. */
export function assemble(source: ResumeContent, reply: string): Run {
  let out: any;
  try {
    out = JSON.parse(reply.slice(reply.indexOf('{'), reply.lastIndexOf('}') + 1));
  } catch (cause) {
    throw Object.assign(unusable(), { cause });
  }
  if (!Array.isArray(out.bullets)) throw unusable();

  const rewrites = new Map<string, { text: string; rank: number }>();
  out.bullets.forEach((b: any, rank: number) => {
    if (typeof b?.from === 'string' && typeof b.text === 'string') {
      rewrites.set(b.from, { text: b.text.trim(), rank });
    }
  });
  const rank = (id: string) => rewrites.get(id)?.rank ?? Number.MAX_SAFE_INTEGER;
  const apply = <T extends { bullets: { id: string; text: string }[] }>(entry: T): T => ({
    ...entry,
    bullets: [...entry.bullets]
      .sort((a, b) => rank(a.id) - rank(b.id))
      .map((b) => ({ id: b.id, from: b.id, text: rewrites.get(b.id)?.text || b.text })),
  });

  const skillOrder = new Map<string, string[]>(
    (Array.isArray(out.skills) ? out.skills : []).map((s: any) => [s?.id, s?.items]),
  );
  return {
    ...source,
    summary:
      source.summary && typeof out.summary === 'string'
        ? { ...source.summary, text: out.summary.trim() }
        : source.summary,
    experience: source.experience?.map(apply),
    projects: source.projects?.map(apply),
    skills: source.skills?.map((group) => {
      const items = skillOrder.get(group.id);
      return Array.isArray(items) && items.length
        ? { ...group, items: items.filter((i) => typeof i === 'string') }
        : group;
    }),
    jd: {
      title: typeof out.jd?.title === 'string' ? out.jd.title : null,
      company: typeof out.jd?.company === 'string' ? out.jd.company : null,
      keywords: Array.isArray(out.jd?.keywords)
        ? out.jd.keywords.filter((k: unknown) => typeof k === 'string').slice(0, 25)
        : [],
    },
  };
}
