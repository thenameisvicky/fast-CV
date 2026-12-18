import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { tailorResume } from '@jumpjob/shared';

const server = setupServer();
beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

const resume = {
  name: 'Asha',
  experience: [
    {
      id: 'e1',
      org: 'Pay',
      role: 'Engineer',
      dates: '2020',
      location: '',
      bullets: [
        { id: 'b1', text: 'Wrote SQL reports' },
        { id: 'b2', text: 'Built Go services' },
      ],
    },
  ],
  skills: [{ id: 's1', label: 'Languages', items: ['SQL', 'Go'] }],
};

/** Answers each prompt the way a model would, with one invention to be ignored. */
const answer = (prompt: string) => {
  if (prompt.includes('JOB POSTING')) return { title: 'SRE', company: 'Acme', keywords: ['Go'] };
  if (prompt.includes('SKILL GROUPS')) return { groups: [{ id: 's1', items: ['Go', 'Rust'] }] };
  return {
    bullets: [
      { from: 'b2', text: 'Built Go services at scale' },
      { from: 'b9', text: 'Invented bullet' },
    ],
  };
};

describe('tailoring with your own key', () => {
  it('sends the key only to the provider and keeps what the model dropped', async () => {
    const seen: string[] = [];
    server.use(
      http.post('https://api.openai.com/v1/chat/completions', async ({ request }) => {
        seen.push(request.headers.get('authorization')!);
        const body = (await request.json()) as { messages: { content: string }[] };
        const content = JSON.stringify(answer(body.messages[1]!.content));
        return HttpResponse.json({ choices: [{ message: { content } }] });
      }),
    );
    const run = await tailorResume(resume, 'A job', {
      provider: 'openai',
      model: 'm',
      apiKey: 'sk-test',
    });
    expect(new Set(seen)).toEqual(new Set(['Bearer sk-test']));
    expect(run.experience![0]!.bullets.map((b) => b.text)).toEqual([
      'Built Go services at scale',
      'Wrote SQL reports',
    ]);
    // a re-ordering that adds or drops a skill is refused
    expect(run.skills![0]!.items).toEqual(['SQL', 'Go']);
    expect(JSON.stringify(run)).not.toContain('sk-test');
  });

  it('fails when every section fails', async () => {
    server.use(
      http.post('http://127.0.0.1:11434/api/chat', async ({ request }) => {
        const body = (await request.json()) as { messages: { content: string }[] };
        if (body.messages[1]!.content.includes('JOB POSTING')) {
          return HttpResponse.json({ message: { content: '{"title":"SRE","keywords":[]}' } });
        }
        return new HttpResponse(null, { status: 500 });
      }),
    );
    await expect(
      tailorResume(resume, 'A job', {
        provider: 'ollama',
        model: 'm',
        localUrl: 'http://127.0.0.1:11434',
      }),
    ).rejects.toThrow('local model');
  });
});
