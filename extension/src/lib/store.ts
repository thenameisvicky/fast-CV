// Everything the extension keeps. It stays in this browser; API keys are never sent to JumpJob.
import { browser } from '#imports';
import type { Run } from '@jumpjob/shared';
import { DEFAULT_LOCAL_URL, type Vendor } from '@jumpjob/shared';

export type Mode = 'managed' | 'byo' | 'local';

export interface Prefs {
  mode?: Mode;
  vendor?: Vendor;
  keys: Partial<Record<Vendor, string>>;
  models: Partial<Record<Vendor, string>>;
  managedModelId?: string;
  localUrl?: string;
  localModel?: string;
  resumeId?: string;
}

/** The last craft, kept so closing the popup loses nothing. */
export interface Craft {
  status: 'running' | 'done' | 'failed';
  startedAt: number;
  mode?: Mode;
  jobTitle?: string;
  stage?: string;
  error?: string;
  wireId?: string;
  notSaved?: string;
  run?: Run;
}

export interface Launcher {
  /** distance from the bottom of the window, in pixels */
  bottom: number;
  hiddenHosts: string[];
  /** origins the user switched the launcher on for */
  sites: string[];
}

async function read<T>(key: string, fallback: T): Promise<T> {
  return ((await browser.storage.local.get(key))[key] as T | undefined) ?? fallback;
}

export const store = {
  prefs: () => read<Prefs>('prefs', { keys: {}, models: {}, localUrl: DEFAULT_LOCAL_URL }),
  async setPrefs(patch: Partial<Prefs>) {
    await browser.storage.local.set({ prefs: { ...(await store.prefs()), ...patch } });
  },
  craft: () => read<Craft | null>('craft', null),
  setCraft: (craft: Craft | null) => browser.storage.local.set({ craft }),
  launcher: () => read<Launcher>('launcher', { bottom: 24, hiddenHosts: [], sites: [] }),
  async setLauncher(patch: Partial<Launcher>) {
    await browser.storage.local.set({ launcher: { ...(await store.launcher()), ...patch } });
  },
};
