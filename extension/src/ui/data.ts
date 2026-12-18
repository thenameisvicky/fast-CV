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

export const refresh = () => queryClient.invalidateQueries();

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

export const openDashboard = (path: string) => void browser.tabs.create({ url: DASHBOARD_URL + path });

export async function downloadPdf(wireId: string | undefined) {
  const url = URL.createObjectURL(fromBase64(await call('pdf', wireId), 'application/pdf'));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'resume.pdf';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export function readPdf(file: File): Promise<string> {
  if (file.type !== 'application/pdf') return Promise.reject(new Error('Choose a PDF file.'));
  if (file.size > 7 * 1024 * 1024) return Promise.reject(new Error('The PDF must be under 7 MB.'));
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1]!);
    reader.onerror = () => reject(new Error('Could not read the file.'));
    reader.readAsDataURL(file);
  });
}
