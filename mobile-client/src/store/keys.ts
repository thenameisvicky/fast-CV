import * as SecureStore from 'expo-secure-store';
import type { Vendor } from '@jumpjob/shared';

// The user's own model keys. They stay in the phone's secure store and go only to the provider.
const name = (vendor: Vendor) => `jumpjob.key.${vendor}`;

export const getKey = (vendor: Vendor) => SecureStore.getItemAsync(name(vendor));
export const setKey = (vendor: Vendor, key: string) =>
  key ? SecureStore.setItemAsync(name(vendor), key) : SecureStore.deleteItemAsync(name(vendor));

export async function clearKeys() {
  await Promise.all((['gemini', 'openai', 'anthropic'] as const).map((v) => setKey(v, '')));
}
