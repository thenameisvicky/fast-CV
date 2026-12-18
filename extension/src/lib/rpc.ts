import { browser } from '#imports';
import type { Handlers } from './handlers';

export type Method = keyof Handlers;

export interface Reply {
  ok: boolean;
  data?: unknown;
  error?: string;
  fields?: Record<string, string>;
}

export class RpcError extends Error {
  constructor(
    message: string,
    readonly fields: Record<string, string> = {},
  ) {
    super(message);
  }
}

/** Asks the background script to do something. */
export async function call<M extends Method>(
  method: M,
  ...args: Parameters<Handlers[M]>
): Promise<Awaited<ReturnType<Handlers[M]>>> {
  const reply = (await browser.runtime.sendMessage({ method, args })) as Reply;
  if (!reply?.ok) throw new RpcError(reply?.error ?? 'JumpJob did not answer.', reply?.fields);
  return reply.data as Awaited<ReturnType<Handlers[M]>>;
}
