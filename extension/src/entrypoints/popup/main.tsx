import { useMutation, useQuery } from '@tanstack/react-query';
import { browser } from '#imports';
import { JOB_SITES } from '@/lib/sites';
import { store } from '@/lib/store';
import { Button } from '@/ui/atoms';
import { mount } from '@/ui/mount';
import { Panel } from '@/ui/Panel';

const onJobSite = (url: URL) =>
  JOB_SITES.some((p) => url.hostname.endsWith(p.split('*.')[1]!.split('/')[0]!));

async function currentTab() {
  const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
  const url = tab?.url ? new URL(tab.url) : null;
  return { tab, url: url && /^https?:$/.test(url.protocol) ? url : null };
}

/** Popup only: open the side panel, and switch the launcher on or back on for this site. */
function Extras() {
  const { data, refetch } = useQuery({
    queryKey: ['tab'],
    queryFn: async () => ({ ...(await currentTab()), launcher: await store.launcher() }),
  });
  const openSide = () => {
    // Called straight from the click: both browsers require that.
    const sidebar = (browser as unknown as { sidebarAction?: { open(): Promise<void> } }).sidebarAction;
    if (sidebar) void sidebar.open();
    else if (data?.tab?.windowId !== undefined) void (browser as any).sidePanel.open({ windowId: data.tab.windowId });
    window.close();
  };
  const enable = useMutation({
    mutationFn: async () => {
      const { url, launcher, tab } = data!;
      const hidden = launcher.hiddenHosts.filter((h) => h !== url!.hostname);
      let { sites } = launcher;
      if (!onJobSite(url!)) {
        // match patterns have no port
        const site = `${url!.protocol}//${url!.hostname}`;
        if (!(await browser.permissions.request({ origins: [`${site}/*`] }))) return;
        sites = [...new Set([...sites, site])];
      }
      await store.setLauncher({ hiddenHosts: hidden, sites });
      if (tab?.id !== undefined) await browser.tabs.reload(tab.id);
    },
    onSuccess: () => refetch(),
  });

  const url = data?.url;
  const hidden = url && data.launcher.hiddenHosts.includes(url.hostname);
  const shown = url && !hidden && (onJobSite(url) || data.launcher.sites.includes(`${url.protocol}//${url.hostname}`));

  return (
    <>
      <Button variant="ghost" className="justify-start font-medium!" onClick={openSide}>
        Open in side panel
      </Button>
      {url && !shown && (
        <Button variant="ghost" className="justify-start font-medium!" onClick={() => enable.mutate()}>
          Show button on this site
        </Button>
      )}
    </>
  );
}

mount(<Panel extra={<Extras />} />);
