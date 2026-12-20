import * as SecureStore from 'expo-secure-store';
import type { Vendor } from '@jumpjob/shared';
import { createStore } from './create';

export interface Prefs {
  theme: 'system' | 'light' | 'dark';
  /** off until the person turns it on */
  vibrate: boolean;
  /** Managed or own key; a phone runs no local model. */
  mode?: 'managed' | 'byo';
  vendor?: Vendor;
  modelNames: Partial<Record<Vendor, string>>;
  managedModelId?: string;
  /** the backend has no default resume, so the phone remembers one */
  resumeId?: string;
}

const KEY = 'jumpjob.prefs';
const store = createStore<Prefs>({ theme: 'system', vibrate: false, modelNames: {} });

export const usePrefs = store.use;
export const getPrefs = store.get;

export async function loadPrefs() {
  const saved = await SecureStore.getItemAsync(KEY).catch(() => null);
  if (saved) store.set(JSON.parse(saved) as Partial<Prefs>);
}

export function setPrefs(patch: Partial<Prefs>) {
  store.set(patch);
  void SecureStore.setItemAsync(KEY, JSON.stringify(store.get()));
}
