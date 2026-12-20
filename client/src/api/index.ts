import { createApi, type Session } from '@jumpjob/shared';

// The access token lives in memory only. The refresh token is in an httpOnly cookie that the
// backend sets; the flag only records that there is one, so visitors do not cause calls.
const FLAG = 'jumpjob.signedIn';
let access: string | undefined;

export const session: Session = {
  access: async () => access,
  save: async (tokens) => {
    access = tokens.access_token;
    localStorage.setItem(FLAG, '1');
  },
  refreshBody: async () => (localStorage.getItem(FLAG) ? {} : null),
  clear: async () => {
    access = undefined;
    localStorage.removeItem(FLAG);
  },
  lock: async (task) => await navigator.locks.request('jumpjob-refresh', task),
};

export const api = createApi({
  baseUrl: '/api/v1',
  session,
  headers: { 'x-session': 'cookie' },
  onSignedOut: () => location.assign('/signin'),
});

export async function signOut() {
  await api.logout();
  location.assign('/signin');
}

/** Where to go after signing in: onboarding until a model provider is chosen. */
export async function afterSignIn() {
  return (await api.settings()).default_provider ? '/dashboard' : '/onboarding';
}
