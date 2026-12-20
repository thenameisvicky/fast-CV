import * as Crypto from 'expo-crypto';
import * as WebBrowser from 'expo-web-browser';
import { finishSignIn, startSignIn, type PkcePrimitives, type Social } from '@jumpjob/shared';
import { DASHBOARD_URL } from '@/config';
import { api } from '.';

const primitives: PkcePrimitives = {
  random: (bytes) => Crypto.getRandomBytes(bytes),
  async sha256(text) {
    const base64 = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, text, {
      encoding: Crypto.CryptoEncoding.BASE64,
    });
    return Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
  },
};

/** The dashboard page that hands the code back to the app. Register it with Google and GitHub. */
const REDIRECT = `${DASHBOARD_URL}/auth/mobile`;

/** False when the person closed the browser. */
export async function socialSignIn(provider: Social): Promise<boolean> {
  const clientId = (await api.providers())[provider];
  if (!clientId) throw new Error('This sign-in option is not set up yet.');
  const { url, pending } = await startSignIn(provider, clientId, REDIRECT, primitives);
  const result = await WebBrowser.openAuthSessionAsync(url, 'jumpjob://auth');
  if (result.type !== 'success') return false;
  await api.sso(finishSignIn(result.url, pending, REDIRECT));
  return true;
}
