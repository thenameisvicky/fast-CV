import { browser } from '#imports';
import { createApi, type Session } from '@jumpjob/shared';
import { API_URL } from './config';

type Held = { access: string; refresh: string };

const held = async () =>
  (await browser.storage.local.get('session')).session as Held | undefined;

const session: Session = {
  access: async () => (await held())?.access,
  save: async (tokens) => {
    await browser.storage.local.set({
      session: { access: tokens.access_token, refresh: tokens.refresh_token },
    });
  },
  refreshBody: async () => {
    const current = await held();
    return current ? { refresh_token: current.refresh } : null;
  },
  clear: async () => {
    await browser.storage.local.remove(['session', 'craft']);
  },
};

// Only the background script uses this, so exactly one place ever refreshes the tokens.
export const api = createApi({
  baseUrl: `${API_URL}/api/v1`,
  session,
  credentials: 'omit',
});
