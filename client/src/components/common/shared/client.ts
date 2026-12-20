import { z } from 'zod';
import { ApiError } from './errors';
import * as s from './schemas';

/** How a platform holds the sign-in. The dashboard and the extension differ only here. */
export interface Session {
  access(): Promise<string | undefined>;
  /** Stores a fresh sign-in. */
  save(tokens: s.Tokens): Promise<void>;
  /** The body of a refresh or logout call; null when there is nothing to send. */
  refreshBody(): Promise<Record<string, string> | null>;
  clear(): Promise<void>;
  /** Runs one refresh at a time across tabs, where the platform can. */
  lock?<T>(task: () => Promise<T>): Promise<T>;
}

export interface ClientOptions {
  /** e.g. '/api/v1' or 'http://localhost:8080/api/v1' */
  baseUrl: string;
  session: Session;
  headers?: Record<string, string>;
  credentials?: RequestCredentials;
  onSignedOut?: () => void;
  fetch?: typeof fetch;
}

const ok = z.looseObject({});

export function createApi(options: ClientOptions) {
  const { baseUrl, session } = options;
  const doFetch = options.fetch ?? ((input, init) => globalThis.fetch(input, init));
  let refreshing: Promise<boolean> | null = null;

  async function send(method: string, path: string, body?: unknown, access?: string) {
    const headers: Record<string, string> = { ...options.headers };
    if (body !== undefined) headers['content-type'] = 'application/json';
    if (access) headers.authorization = `Bearer ${access}`;
    try {
      return await doFetch(baseUrl + path, {
        method,
        headers,
        credentials: options.credentials ?? 'same-origin',
        body: body === undefined ? undefined : JSON.stringify(body),
      });
    } catch {
      throw new ApiError(0, 'offline', 'Cannot reach JumpJob.');
    }
  }

  async function toError(res: Response): Promise<ApiError> {
    const error = ((await res.json().catch(() => null)) as any)?.error ?? {};
    return new ApiError(
      res.status,
      error.code ?? 'error',
      error.message ?? `Request failed (${res.status})`,
      error.fields,
      Number(res.headers.get('retry-after')) || null,
      res.headers.get('x-request-id'),
    );
  }

  async function renew(): Promise<boolean> {
    const body = await session.refreshBody();
    if (!body) return false;
    const res = await send('POST', '/auth/refresh', body);
    if (res.ok) {
      await session.save(s.tokens.parse(await res.json()));
      return true;
    }
    if (res.status === 401) {
      await session.clear();
      return false;
    }
    throw await toError(res);
  }

  /** Concurrent callers share one refresh: using a rotated token twice ends every session. */
  function refresh(): Promise<boolean> {
    refreshing ??= (session.lock ? session.lock(renew) : renew()).finally(() => {
      refreshing = null;
    });
    return refreshing;
  }

  async function raw(method: string, path: string, body?: unknown, auth = true): Promise<Response> {
    let access = auth ? await session.access() : undefined;
    if (auth && !access && (await refresh())) access = await session.access();
    let res = await send(method, path, body, access);
    if (auth && res.status === 401) {
      // Another call may already have renewed it.
      const current = await session.access();
      if ((current && current !== access) || (await refresh())) {
        res = await send(method, path, body, await session.access());
      }
    }
    if (res.ok) return res;
    const error = await toError(res);
    if (auth && error.status === 401) options.onSignedOut?.();
    throw error;
  }

  async function call<T extends z.ZodType>(
    schema: T,
    method: string,
    path: string,
    body?: unknown,
    auth = true,
  ): Promise<z.output<T>> {
    const res = await raw(method, path, body, auth);
    const parsed = schema.safeParse(await res.json().catch(() => null));
    if (!parsed.success) {
      throw new ApiError(res.status, 'bad_response', 'The server sent an unexpected reply.');
    }
    return parsed.data;
  }

  const signIn = async (path: string, body: unknown) => {
    await session.save(await call(s.tokens, 'POST', path, body, false));
  };
  const blob = async (method: string, path: string, body?: unknown) =>
    (await raw(method, path, body)).blob();
  const id = encodeURIComponent;

  return {
    /** True when a sign-in is held or can be renewed. */
    restore: async () => Boolean(await session.access()) || refresh(),

    signup: (email: string, password: string) => signIn('/auth/signup', { email, password }),
    login: (email: string, password: string) => signIn('/auth/login', { email, password }),
    sso: (body: {
      provider: string;
      code: string;
      code_verifier: string;
      redirect_uri: string;
      nonce: string;
    }) => signIn('/auth/sso', body),
    providers: () =>
      call(z.object({ google: z.string(), github: z.string() }), 'GET', '/auth/providers', undefined, false),
    async logout() {
      const body = await session.refreshBody();
      if (body) await send('POST', '/auth/logout', body).catch(() => {});
      await session.clear();
    },

    me: () => call(s.me, 'GET', '/me'),
    billing: () => call(s.billing, 'GET', '/billing'),
    plansPage: async () => (await raw('GET', '/billing/plans')).text(),
    settings: () => call(s.settings, 'GET', '/settings'),
    saveSettings: (body: Partial<s.Settings>) => call(ok, 'PUT', '/settings', body),

    resumes: () => call(z.array(s.resume), 'GET', '/resumes'),
    resume: (resumeId: string) => call(s.resume, 'GET', `/resumes/${id(resumeId)}`),
    createResume: (name: string, content: s.ResumeContent) =>
      call(s.resume, 'POST', '/resumes', { name: name.slice(0, 100), content }),
    updateResume: (resumeId: string, name: string, content: s.ResumeContent) =>
      call(ok, 'PUT', `/resumes/${id(resumeId)}`, { name, content }),
    deleteResume: (resumeId: string) => call(ok, 'DELETE', `/resumes/${id(resumeId)}`),
    importResume: (pdfBase64: string) =>
      call(s.resumeContent, 'POST', '/resumes/import', { pdf_base64: pdfBase64 }),

    models: () => call(z.array(s.model), 'GET', '/models'),
    craftManaged: (body: {
      resume_id: string;
      model_id: string;
      job_description: string;
      job_url?: string;
    }) =>
      call(
        z.object({ wire_id: z.string(), result: s.run, credits_left: z.number() }),
        'POST',
        '/wire/managed',
        body,
      ),
    /** Own key and Local results. No field here carries an API key. */
    saveWire: (body: {
      resume_id: string;
      job_url?: string;
      provider: string;
      model: string;
      mode: 'byo' | 'local';
      result: s.Run;
    }) => call(z.object({ wire_id: z.string() }), 'POST', '/wire/save', body),
    render: (resumeId: string, result: s.Run) =>
      call(z.looseObject({ run: s.run }), 'POST', '/wire/render', {
        resume_id: resumeId,
        run: result,
      }),

    wires: (before?: string) =>
      call(z.array(s.wireItem), 'GET', `/wires${before ? `?before=${id(before)}` : ''}`),
    wire: (wireId: string) => call(s.wire, 'GET', `/wires/${id(wireId)}`),
    updateWire: (wireId: string, changes: { result?: s.Run; status?: s.Status }) =>
      call(s.wire, 'PUT', `/wires/${id(wireId)}`, changes),
    deleteWire: (wireId: string) => call(ok, 'DELETE', `/wires/${id(wireId)}`),
    wirePdf: (wireId: string) => blob('GET', `/wires/${id(wireId)}/pdf`),
    pdf: (result: s.Run) => blob('POST', '/wire/pdf', { run: result }),
  };
}

export type Api = ReturnType<typeof createApi>;
