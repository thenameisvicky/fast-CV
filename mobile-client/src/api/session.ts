import * as SecureStore from 'expo-secure-store';
import type { Session } from '@jumpjob/shared';
import { createStore } from '@/store/create';

const ACCESS = 'jumpjob.access';
const REFRESH = 'jumpjob.refresh';

export const auth = createStore<{ status: 'loading' | 'in' | 'out' }>({ status: 'loading' });

/** Tokens live in the secure store and nowhere else. */
export const session: Session = {
  access: async () => (await SecureStore.getItemAsync(ACCESS)) ?? undefined,
  async save(tokens) {
    await SecureStore.setItemAsync(ACCESS, tokens.access_token);
    if (tokens.refresh_token) await SecureStore.setItemAsync(REFRESH, tokens.refresh_token);
    auth.set({ status: 'in' });
  },
  async refreshBody() {
    const token = await SecureStore.getItemAsync(REFRESH);
    return token ? { refresh_token: token } : null;
  },
  async clear() {
    await SecureStore.deleteItemAsync(ACCESS);
    await SecureStore.deleteItemAsync(REFRESH);
    auth.set({ status: 'out' });
  },
};

export async function restoreSession() {
  const held = await SecureStore.getItemAsync(REFRESH).catch(() => null);
  auth.set({ status: held ? 'in' : 'out' });
}
