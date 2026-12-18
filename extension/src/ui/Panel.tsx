import { useMutation } from '@tanstack/react-query';
import { browser } from '#imports';
import type { ReactNode } from 'react';
import { planOf } from '@jumpjob/shared';
import logo from '@/assets/logo.png';
import { call } from '@/lib/rpc';
import { Alert, Button, cx } from './atoms';
import { openDashboard, refresh, useAccount } from './data';
import { Craft } from './Craft';
import { SignIn } from './SignIn';

/**
 * The same panel in the popup, the side panel and the launcher on a page. It does only what belongs
 * beside a job posting; resumes, the tracker and plans live on the dashboard.
 */
export function Panel({ extra }: { extra?: ReactNode }) {
  const { data, error } = useAccount();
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
        <main className="flex min-h-0 flex-1 flex-col overflow-y-auto p-4">
          <Craft account={data} />
        </main>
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
