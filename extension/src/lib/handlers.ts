// Everything the background script does for the panel, the options page and the launcher.
import { browser } from '#imports';
import {
  DEFAULT_LOCAL_URL,
  DEFAULT_MODELS,
  describeError,
  finishSignIn,
  MIN_JOB_CHARS,
  startSignIn,
  tailorResume,
  type LlmSettings,
  type Social,
  type Status,
} from '@jumpjob/shared';
import { toBase64 } from './base64';
import { extractJob } from './jd';
import { api } from './session';
import { store, type Craft, type Mode, type Prefs } from './store';

export interface CraftRequest {
  resumeId: string;
  jobText: string;
  jobUrl?: string;
  jobTitle?: string;
  mode: Mode;
}

async function loadAccount() {
  const [me, settings, resumes, models] = await Promise.all([api.me(), api.settings(), api.resumes(), api.models()]);
  return { me, settings, resumes, models };
}
/** What the server last said, so changing a local choice does not ask it again. */
let known: Awaited<ReturnType<typeof loadAccount>> | undefined;

/** Choices made on the web apply until something is chosen in this browser. */
async function preferences({ settings: remote, me }: Pick<NonNullable<typeof known>, 'settings' | 'me'>): Promise<Prefs & { mode: Mode }> {
  const local = await store.prefs();
  const provider = remote.default_provider;
  const vendor =
    provider === 'gemini' || provider === 'openai' || provider === 'anthropic' ? provider : undefined;
  const fallback: Mode =
    provider === 'local' ? 'local' : vendor ? 'byo' : me.is_paid || me.credits_left > 0 ? 'managed' : 'local';
  return {
    ...local,
    mode: local.mode ?? fallback,
    vendor: local.vendor ?? vendor ?? 'gemini',
    managedModelId: local.managedModelId ?? (provider === 'managed' ? (remote.default_model ?? undefined) : undefined),
    localModel: local.localModel ?? (provider === 'local' ? (remote.default_model ?? undefined) : undefined),
    localUrl: local.localUrl ?? remote.local_llm_url ?? DEFAULT_LOCAL_URL,
  };
}

function llmFor(mode: Mode, prefs: Prefs): LlmSettings {
  if (mode === 'local') {
    return {
      provider: 'ollama',
      model: prefs.localModel || DEFAULT_MODELS.ollama,
      localUrl: prefs.localUrl || DEFAULT_LOCAL_URL,
    };
  }
  const provider = prefs.vendor ?? 'gemini';
  const apiKey = prefs.keys[provider];
  if (!apiKey) throw new Error(`Add your ${provider} API key in the extension settings.`);
  return { provider, apiKey, model: prefs.models[provider] || DEFAULT_MODELS[provider] };
}

async function runCraft(request: CraftRequest, startedAt: number) {
  const about = { startedAt, mode: request.mode, jobTitle: request.jobTitle };
  const update = (patch: Partial<Craft>) => store.setCraft({ status: 'running', ...about, ...patch });
  // Chrome stops an idle background script; calling an API now and then keeps it awake.
  const awake = setInterval(() => void browser.runtime.getPlatformInfo(), 20_000);
  try {
    const [me, settings] = await Promise.all([api.me(), api.settings()]);
    const prefs = await preferences({ me, settings });
    const jobUrl = request.jobUrl && /^https?:/.test(request.jobUrl) && request.jobUrl.length <= 2000 ? request.jobUrl : undefined;

    if (request.mode === 'managed') {
      await update({ stage: 'Writing and checking, up to a minute' });
      const models = await api.models();
      const model = models.find((m) => m.id === prefs.managedModelId) ?? models[0];
      if (!model) throw new Error('No managed model is available.');
      const res = await api.craftManaged({
        resume_id: request.resumeId,
        model_id: model.id,
        job_description: request.jobText,
        job_url: jobUrl,
      });
      return await store.setCraft({ status: 'done', ...about, wireId: res.wire_id, run: res.result });
    }

    const llm = llmFor(request.mode, prefs);
    const resume = await api.resume(request.resumeId);
    const draft = await tailorResume(resume.content, request.jobText, llm, (stage) => void update({ stage }));
    await update({ stage: 'Checking it against your resume' });
    // The server checks the result against the resume, as it does for Managed. No key is sent.
    const checked = await api.render(resume.id, draft);
    const done: Craft = { status: 'done', ...about, run: checked.run };
    try {
      done.wireId = (
        await api.saveWire({
          resume_id: resume.id,
          job_url: jobUrl,
          provider: llm.provider,
          model: llm.model,
          mode: request.mode,
          result: draft,
        })
      ).wire_id;
    } catch (e) {
      done.notSaved = describeError(e);
    }
    await store.setCraft(done);
  } catch (e) {
    await store.setCraft({ status: 'failed', ...about, error: describeError(e) });
  } finally {
    clearInterval(awake);
  }
}

export const handlers = {
  async account(fresh = true) {
    if (!(await api.restore())) {
      known = undefined;
      return { signedIn: false as const };
    }
    if (fresh || !known) known = await loadAccount();
    const { me, resumes, models } = known;
    const prefs = await preferences(known);
    const own = resumes.filter((r) => !r.is_template);
    return {
      signedIn: true as const,
      me,
      models,
      resumes: own,
      // keys stay in the background and the options page
      prefs: {
        mode: prefs.mode,
        vendor: prefs.vendor!,
        hasKey: Boolean(prefs.keys[prefs.vendor!]),
        managedModelId: prefs.managedModelId,
        resumeId: (own.find((r) => r.id === prefs.resumeId) ?? own[0])?.id,
      },
    };
  },
  choose: (patch: Pick<Prefs, 'mode' | 'vendor' | 'managedModelId' | 'resumeId'>) => store.setPrefs(patch),

  login: (email: string, password: string) => api.login(email, password),
  signup: (email: string, password: string) => api.signup(email, password),
  async social(provider: Social) {
    const clientId = (await api.providers())[provider];
    if (!clientId) throw new Error('This sign-in option is not set up yet.');
    const redirectUri = browser.identity.getRedirectURL();
    const { url, pending } = await startSignIn(provider, clientId, redirectUri);
    const back = await browser.identity.launchWebAuthFlow({ url, interactive: true });
    if (!back) throw new Error('Sign-in was not completed.');
    await api.sso(finishSignIn(back, pending, redirectUri));
  },
  logout: () => api.logout(),

  async craft(request: CraftRequest) {
    if (request.jobText.trim().length < MIN_JOB_CHARS) {
      throw new Error(`The job description needs at least ${MIN_JOB_CHARS} characters.`);
    }
    const running = await store.craft();
    // a run older than five minutes was cut off with the background script
    if (running?.status === 'running' && Date.now() - running.startedAt < 300_000) {
      throw new Error('A resume is already being crafted.');
    }
    const startedAt = Date.now();
    await store.setCraft({ status: 'running', startedAt, mode: request.mode, jobTitle: request.jobTitle, stage: 'Starting' });
    void runCraft(request, startedAt); // the panel follows the progress in storage
  },
  async pdf(wireId: string | undefined) {
    const craft = await store.craft();
    if (wireId) return toBase64(await api.wirePdf(wireId));
    if (!craft?.run) throw new Error('There is nothing to download yet.');
    return toBase64(await api.pdf(craft.run));
  },

  /** "Mark as applied" right after applying on the job's page. */
  async setStatus(wireId: string, status: Status) {
    await api.updateWire(wireId, { status });
  },

  /** The job description from the tab the panel is on. */
  async readPage(tabId?: number) {
    const id = tabId ?? (await browser.tabs.query({ active: true, currentWindow: true }))[0]?.id;
    if (id === undefined) throw new Error('No page to read.');
    // the launcher is already on job sites; elsewhere the click on our icon grants access
    const fromPage = await browser.tabs.sendMessage(id, { type: 'jumpjob:extract' }).catch(() => null);
    if (fromPage) return fromPage as ReturnType<typeof extractJob>;
    try {
      const [result] = await browser.scripting.executeScript({ target: { tabId: id }, func: extractJob });
      return result!.result as ReturnType<typeof extractJob>;
    } catch {
      throw new Error('This page cannot be read. Paste the job description instead.');
    }
  },
};

export type Handlers = typeof handlers;
