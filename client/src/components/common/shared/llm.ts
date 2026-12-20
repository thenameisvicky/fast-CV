// Own key and Local modes: the app calls the model itself, so a key never reaches our backend.
import type { ResumeContent, Run } from './schemas';

export type Vendor = 'gemini' | 'openai' | 'anthropic';

export type LlmSettings =
  | { provider: Vendor; model: string; apiKey: string }
  | { provider: 'ollama'; model: string; localUrl: string };

export const DEFAULT_MODELS = {
  gemini: 'gemini-3.6-flash',
  openai: 'gpt-6-luna',
  anthropic: 'claude-haiku-5-5',
  ollama: 'qwen2.5:7b',
};
export const DEFAULT_LOCAL_URL = 'http://127.0.0.1:11434';

const RULES = `HARD RULES — these override everything else:
- You may ONLY restate facts that appear in the SOURCE text you are given.
- You may re-order, re-weight, drop, and re-word.
- You may adopt the job description's terminology ONLY when it names the same
  thing the source already describes.
- You may NEVER add a technology, tool, employer, metric, number, duration,
  team size, or outcome that is not in the SOURCE.
- If the job wants something the source does not show, leave it out. Do not
  imply it. Omission is correct; invention is a failure.
- Keep each rewritten bullet within ~10% of the original length.`;

async function post(url: string, headers: Record<string, string>, body: unknown): Promise<any> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const detail = (await res.json().catch(() => null)) as any;
    const reason = detail?.error?.message ?? detail?.error;
    throw new Error(`The model returned ${res.status}${reason ? `: ${reason}` : ''}`);
  }
  return res.json();
}

async function chat(system: string, user: string, llm: LlmSettings): Promise<string> {
  const messages = [
    { role: 'system', content: system },
    { role: 'user', content: user },
  ];
  if (llm.provider === 'ollama') {
    try {
      const body = await post(`${llm.localUrl.replace(/\/$/, '')}/api/chat`, {}, {
        model: llm.model,
        stream: false,
        format: 'json',
        options: { temperature: 0.2, num_ctx: 8192 },
        messages,
      });
      return body.message.content;
    } catch (e) {
      throw new Error(
        `The local model at ${llm.localUrl} failed (${(e as Error).message}). Is Ollama running, with OLLAMA_ORIGINS allowing this app?`,
      );
    }
  }
  if (llm.provider === 'gemini') {
    const body = await post(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(llm.model)}:generateContent`,
      { 'x-goog-api-key': llm.apiKey },
      {
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: 'user', parts: [{ text: user }] }],
        generationConfig: { temperature: 0.2, responseMimeType: 'application/json' },
      },
    );
    return body.candidates[0].content.parts[0].text;
  }
  if (llm.provider === 'openai') {
    const body = await post(
      'https://api.openai.com/v1/chat/completions',
      { authorization: `Bearer ${llm.apiKey}` },
      { model: llm.model, response_format: { type: 'json_object' }, messages },
    );
    return body.choices[0].message.content;
  }
  const body = await post(
    'https://api.anthropic.com/v1/messages',
    {
      'x-api-key': llm.apiKey,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    { model: llm.model, max_tokens: 4000, system, messages: [messages[1]] },
  );
  return body.content.find((block: { type: string }) => block.type === 'text').text;
}

async function chatJson(system: string, user: string, llm: LlmSettings): Promise<any> {
  const raw = await chat(system, user, llm);
  try {
    return JSON.parse(raw);
  } catch {
    const match = raw.match(/\{[\s\S]*\}/);
    if (match) return JSON.parse(match[0]);
    throw new Error('The model did not return JSON.');
  }
}

const strings = (list: unknown): string[] =>
  Array.isArray(list) ? list.filter((s) => typeof s === 'string') : [];

type Jd = { title: string | null; company: string | null; mustHave: string[]; keywords: string[] };
type Bullet = { id: string; text: string };

const wanted = (jd: Jd) => [...jd.mustHave, ...jd.keywords].join(', ');

async function readJd(text: string, llm: LlmSettings): Promise<Jd> {
  const out = await chatJson(
    'You extract structured data from job descriptions. Reply with JSON only.',
    `Extract from this job posting.

Return JSON:
{"title": string, "company": string|null,
 "must_have": [string],   // concrete requirements, max 12, short noun phrases
 "keywords": [string]}    // technologies/skills named, max 25, as written

JOB POSTING:
${text.slice(0, 9000)}`,
    llm,
  );
  return {
    title: typeof out.title === 'string' ? out.title : null,
    company: typeof out.company === 'string' ? out.company : null,
    mustHave: strings(out.must_have).slice(0, 12),
    keywords: strings(out.keywords).slice(0, 25),
  };
}

async function tailorBullets(label: string, bullets: Bullet[], jd: Jd, llm: LlmSettings) {
  if (!bullets.length) return bullets;
  const out = await chatJson(
    `You re-angle existing resume bullets toward a job. ${RULES}`,
    `SOURCE BULLETS for "${label}" — each line is "id: text".
${bullets.map((b) => `${b.id}: ${b.text}`).join('\n')}

TARGET ROLE: ${jd.title || 'unknown'}
WHAT THEY WANT: ${wanted(jd)}

Rewrite each bullet to lead with what this employer cares about. Return every
bullet exactly once. You may change their order. Each output object MUST carry
"from" = the id of the source bullet it was derived from.

Return JSON: {"bullets": [{"from": "<source id>", "text": "<rewritten>"}]}`,
    llm,
  );
  const left = new Map(bullets.map((b) => [b.id, b]));
  const result: (Bullet & { from: string })[] = [];
  for (const b of Array.isArray(out.bullets) ? out.bullets : []) {
    const source = left.get(b.from);
    if (!source) continue;
    left.delete(b.from);
    result.push({ id: source.id, from: source.id, text: String(b.text || source.text).trim() });
  }
  // Anything the model dropped stays, unchanged. Silent loss is worse than noise.
  for (const b of left.values()) result.push({ id: b.id, from: b.id, text: b.text });
  return result;
}

async function orderSkills(groups: NonNullable<ResumeContent['skills']>, jd: Jd, llm: LlmSettings) {
  const out = await chatJson(
    'You re-order existing resume skills. You never add skills. Reply JSON only.',
    `SKILL GROUPS (id | label: items):
${groups.map((g) => `${g.id} | ${g.label}: ${g.items.join(', ')}`).join('\n')}

TARGET ROLE: ${jd.title || 'unknown'}
WHAT THEY WANT: ${wanted(jd)}

Within each group, re-order the items so the ones this job asks for come first.
Do NOT add, rename, or remove any item. Return every group.

Return JSON: {"groups": [{"id": string, "items": [string]}]}`,
    llm,
  );
  const order = new Map<string, string[]>(
    (Array.isArray(out.groups) ? out.groups : []).map((g: any) => [g.id, strings(g.items)]),
  );
  return groups.map((g) => {
    const items = order.get(g.id);
    // only an exact re-ordering is accepted
    return items && items.length === g.items.length && items.every((i) => g.items.includes(i))
      ? { ...g, items }
      : g;
  });
}

/** Tailors section by section. A section that fails stays as it was. */
export async function tailorResume(
  source: ResumeContent,
  jobText: string,
  llm: LlmSettings,
  progress: (stage: string) => void = () => {},
): Promise<Run> {
  progress('Reading the job description');
  const jd = await readJd(jobText, llm);
  const run: Run = { ...(JSON.parse(JSON.stringify(source)) as ResumeContent), jd };
  const tasks: [string, () => Promise<unknown>][] = [];

  if (run.summary) {
    const summary = run.summary;
    tasks.push([
      'summary',
      async () => {
        const out = await chatJson(
          `You re-angle an existing resume summary toward a job. ${RULES}`,
          `SOURCE SUMMARY (the only facts you may use):
${summary.text}

TARGET ROLE: ${jd.title || 'unknown'}
WHAT THEY WANT: ${wanted(jd)}

Rewrite the summary so the parts relevant to this role come first and use their
words where they already match. Same length. Return JSON: {"text": string}`,
          llm,
        );
        run.summary = { ...summary, text: String(out.text || summary.text).trim() };
      },
    ]);
  }
  if (run.skills?.length) {
    const skills = run.skills;
    tasks.push(['skills', async () => (run.skills = await orderSkills(skills, jd, llm))]);
  }
  for (const e of run.experience ?? []) {
    tasks.push([e.org, async () => (e.bullets = await tailorBullets(`${e.role} at ${e.org}`, e.bullets, jd, llm))]);
  }
  for (const p of run.projects ?? []) {
    tasks.push([p.name, async () => (p.bullets = await tailorBullets(`${p.name} (${p.stack})`, p.bullets, jd, llm))]);
  }

  let failed = 0;
  let last: unknown;
  for (const [i, [label, task]] of tasks.entries()) {
    progress(`Writing ${label} (${i + 1} of ${tasks.length})`);
    try {
      await task();
    } catch (e) {
      failed++;
      last = e;
    }
  }
  if (tasks.length && failed === tasks.length) throw last;
  return run;
}
