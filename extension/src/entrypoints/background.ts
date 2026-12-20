import { browser, defineBackground } from '#imports';
import { describeError, ApiError } from '@jumpjob/shared';
import { handlers, type Handlers } from '@/lib/handlers';
import type { Reply } from '@/lib/rpc';
import { store } from '@/lib/store';

/** Registers the launcher on the sites the user switched it on for. */
async function registerSites() {
  const { sites } = await store.launcher();
  const id = 'jumpjob-sites';
  await browser.scripting.unregisterContentScripts({ ids: [id] }).catch(() => {});
  if (!sites.length) return;
  await browser.scripting.registerContentScripts([
    { id, js: ['content-scripts/launcher.js'], matches: sites.map((s) => `${s}/*`) },
  ]);
}

export default defineBackground(() => {
  browser.runtime.onInstalled.addListener(({ reason }) => {
    void registerSites();
    if (reason === 'install') void browser.tabs.create({ url: browser.runtime.getURL('/welcome.html') });
  });
  browser.storage.onChanged.addListener((changes) => {
    const before = (changes.launcher?.oldValue as { sites?: string[] } | undefined)?.sites;
    const after = (changes.launcher?.newValue as { sites?: string[] } | undefined)?.sites;
    if (changes.launcher && String(before) !== String(after)) void registerSites();
  });

  browser.runtime.onMessage.addListener((message, sender, reply: (r: Reply) => void) => {
    const { method, args } = message as { method: keyof Handlers | 'launcher'; args: unknown[] };
    const fromOurPage = sender.url?.startsWith(browser.runtime.getURL('/'));

    const work = async () => {
      // A content script sits on a web page, so it may only read and move the launcher.
      if (method === 'launcher') {
        const [patch] = args as [{ bottom?: number; hide?: string }?];
        const current = await store.launcher();
        if (patch?.hide) await store.setLauncher({ hiddenHosts: [...current.hiddenHosts, patch.hide] });
        if (patch?.bottom !== undefined) await store.setLauncher({ bottom: patch.bottom });
        return store.launcher();
      }
      if (!fromOurPage || !Object.hasOwn(handlers, method)) throw new Error('Not allowed.');
      // the panel inside a page reads that page, not whichever tab is in front
      if (method === 'readPage') return handlers.readPage(sender.tab?.id);
      return (handlers[method] as (...a: unknown[]) => unknown)(...args);
    };

    work().then(
      (data) => reply({ ok: true, data }),
      (e) => reply({ ok: false, error: describeError(e), fields: e instanceof ApiError ? e.fields : undefined }),
    );
    return true;
  });
});
