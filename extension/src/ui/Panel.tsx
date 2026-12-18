import { useMutation } from '@tanstack/react-query';
import { browser } from '#imports';
import { useState, type ReactNode } from 'react';
import { planOf } from '@jumpjob/shared';
import logo from '@/assets/logo.png';
import { call } from '@/lib/rpc';
import { Alert, Button, cx } from './atoms';
import { openDashboard, refresh, useAccount } from './data';
import { CraftTab } from './CraftTab';
import { GapsTab } from './GapsTab';
import { ResumeTab } from './ResumeTab';
import { SignIn } from './SignIn';
import { TrackerTab } from './TrackerTab';

const TABS = ['Resume', 'Gaps & ATS', 'Craft', 'Tracker'] as const;

/** The same panel in the popup, the side panel and the launcher on a page. */
export function Panel({ extra }: { extra?: ReactNode }) {
  const { data, error } = useAccount();
  const [tab, setTab] = useState<(typeof TABS)[number]>('Craft');
  const logout = useMutation({ mutationFn: () => call('logout'), onSuccess: refresh });

  return (
    <div className="flex h-full flex-col">
      <header className="flex items-center gap-2 border-b px-4 py-2">
        <img src={logo} alt="" className="h-6" />
        <span className="flex-1 font-semibold">JumpJob</span>
        {data?.signedIn && (
          <span className="bg-muted rounded-md px-2 py-0.5 text-xs font-medium">
            {planOf(data.me.is_paid ? data.me.plan : 'free').name} · {data.me.credits_left} credits
          </span>
        )}
      </header>
      {error && (
        <div className="space-y-2 p-4">
          <Alert>{error.message}</Alert>
          <Button variant="outline" onClick={refresh}>
            Try again
          </Button>
        </div>
      )}
      {!data && !error && <p className="text-muted-foreground p-4">Loading…</p>}
      {data && !data.signedIn && <SignIn />}
      {data?.signedIn && (
        <>
          <div role="tablist" className="flex border-b px-2">
            {TABS.map((t) => (
              <button
                key={t}
                type="button"
                role="tab"
                aria-selected={tab === t}
                onClick={() => setTab(t)}
                className={cx('border-b-2 px-3 py-2 font-medium', tab === t ? '!border-b-foreground' : 'text-muted-foreground border-b-transparent')}
              >
                {t}
              </button>
            ))}
          </div>
          <div role="tabpanel" className="flex min-h-0 flex-1 flex-col overflow-y-auto p-4">
            {tab === 'Resume' && <ResumeTab account={data} />}
            {tab === 'Gaps & ATS' && <GapsTab />}
            {tab === 'Craft' && <CraftTab account={data} />}
            {tab === 'Tracker' && <TrackerTab />}
          </div>
        </>
      )}
      <footer className="flex flex-wrap items-center gap-1 border-t px-2 py-1">
        <Button variant="ghost" onClick={() => openDashboard('/dashboard')}>
          Dashboard
        </Button>
        <Button variant="ghost" onClick={() => browser.runtime.openOptionsPage()}>
          Settings
        </Button>
        {extra}
        {data?.signedIn && (
          <Button variant="ghost" className="ml-auto" onClick={() => logout.mutate()}>
            Log out
          </Button>
        )}
      </footer>
    </div>
  );
}
