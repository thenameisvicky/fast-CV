import { UnavailableError } from '../infrastructure/http/types';
import {
  ANTHROPIC_URL,
  ANTHROPIC_VERSION,
  MODEL_TIMEOUT_MS,
  OPENAI_URL,
} from '../resume/constants';
import type { LlmClient, LlmRequest, LlmResult } from '../resume/types';

export class Llm implements LlmClient {
  constructor(private readonly keys: { anthropic: string; openai: string }) {}

  complete(request: LlmRequest): Promise<LlmResult> {
    if (!this.keys[request.vendor]) throw new UnavailableError('this model is not configured');
    return request.vendor === 'anthropic' ? this.anthropic(request) : this.openai(request);
  }

  private async post(url: string, headers: Record<string, string>, body: object): Promise<any> {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...headers },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(MODEL_TIMEOUT_MS),
    });
    if (!res.ok) throw new Error(`model provider returned ${res.status}`);
    return res.json();
  }

  private async anthropic(request: LlmRequest): Promise<LlmResult> {
    const body = await this.post(
      ANTHROPIC_URL,
      { 'x-api-key': this.keys.anthropic, 'anthropic-version': ANTHROPIC_VERSION },
      {
        model: request.model,
        max_tokens: request.maxTokens,
        // Thinking would spend the output budget the resume needs.
        thinking: { type: 'disabled' },
        system: request.system,
        messages: [{ role: 'user', content: request.user }],
      },
    );
    return {
      text: body.content?.find((b: { type: string }) => b.type === 'text')?.text ?? '',
      inputTokens: body.usage.input_tokens,
      outputTokens: body.usage.output_tokens,
    };
  }

  private async openai(request: LlmRequest): Promise<LlmResult> {
    const body = await this.post(
      OPENAI_URL,
      { authorization: `Bearer ${this.keys.openai}` },
      {
        model: request.model,
        max_completion_tokens: request.maxTokens,
        reasoning_effort: 'none',
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: request.system },
          { role: 'user', content: request.user },
        ],
      },
    );
    return {
      text: body.choices?.[0]?.message?.content ?? '',
      inputTokens: body.usage.prompt_tokens,
      outputTokens: body.usage.completion_tokens,
    };
  }
}
