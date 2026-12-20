import { QueryClient, useQuery } from '@tanstack/react-query';
import { browser } from '#imports';
import { useEffect, useState } from 'react';
import { call } from '@/lib/rpc';
import { store, type Craft } from '@/lib/store';
import { fromBase64 } from '@/lib/base64';
import { DASHBOARD_URL } from '@/lib/config';

export const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

export const useAccount = () => useQuery({ queryKey: ['account'], queryFn: () => call('account') });
export type Account = Extract<Awaited<ReturnType<typeof call<'account'>>>, { signedIn: true }>;

/** After a choice kept in this browser: nothing on the server changed. */
export const refreshChoices = async () => queryClient.setQueryData(['account'], await call('account', false));

export const refresh = () => queryClient.invalidateQueries();

// Signing in or out anywhere updates every open JumpJob page. Token renewals are not a change.
browser.storage.onChanged.addListener((changes) => {
  const session = changes.session;
  if (session && Boolean(session.oldValue) !== Boolean(session.newValue)) void refresh();
});

/** The last craft, followed live: the background writes it to storage. */
export function useCraft() {
  const [craft, setCraft] = useState<Craft | null>(null);
  useEffect(() => {
    void store.craft().then(setCraft);
    const changed = (changes: Record<string, { newValue?: unknown }>) => {
      if (changes.craft) setCraft((changes.craft.newValue as Craft | undefined) ?? null);
    };
    browser.storage.onChanged.addListener(changed);
    return () => browser.storage.onChanged.removeListener(changed);
  }, []);
  return craft;
}

export const openWelcome = () => void browser.tabs.create({ url: browser.runtime.getURL('/welcome.html') });
export const openDashboard = (path: string) => void browser.tabs.create({ url: DASHBOARD_URL + path });

export async function downloadPdf(wireId: string | undefined) {
  const url = URL.createObjectURL(fromBase64(await call('pdf', wireId), 'application/pdf'));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'resume.pdf';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
