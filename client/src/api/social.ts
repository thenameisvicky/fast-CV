import { finishSignIn, startSignIn, type Social } from '@jumpjob/shared';
import { afterSignIn, api } from '.';

const PENDING = 'jumpjob.oauth';
const redirectUri = () => `${location.origin}/auth/callback`;

export async function startSocial(provider: Social) {
  const clientId = (await api.providers())[provider];
  if (!clientId) throw new Error('This sign-in option is not set up yet.');
  const { url, pending } = await startSignIn(provider, clientId, redirectUri());
  sessionStorage.setItem(PENDING, JSON.stringify(pending));
  location.assign(url);
}

export async function finishSocial(): Promise<string> {
  const pending = JSON.parse(sessionStorage.getItem(PENDING) || 'null');
  sessionStorage.removeItem(PENDING);
  await api.sso(finishSignIn(location.href, pending, redirectUri()));
  return afterSignIn();
}
