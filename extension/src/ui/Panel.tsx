import { useMutation } from '@tanstack/react-query';
import { ArrowLeft, Ellipsis, House, X } from 'lucide-react';
import { browser } from '#imports';
import { useEffect, useState, type ReactNode } from 'react';
import { call } from '@/lib/rpc';
import { Alert, Button, Logo, Stage } from './atoms';
import { openDashboard, openWelcome, refresh, useAccount } from './data';
import { closeFrame, inFrame } from './frame';
import { Craft } from './Craft';
import { SignIn } from './SignIn';

const iconButton = 'grid size-8 place-items-center rounded-lg hover:bg-muted';

/** The full logo animation plays the first time the panel opens after the browser starts. */
function useIntro(): boolean | undefined {
  const [playing, setPlaying] = useState<boolean>();
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    void browser.storage.session.get('intro').then(({ intro }) => {
      setPlaying(!intro);
      if (intro) return;
      void browser.storage.session.set({ intro: true });
      timer = setTimeout(() => setPlaying(false), 1500);
    });
    return () => clearTimeout(timer);
  }, []);
  return playing;
}

function Menu({ signedIn, children }: { signedIn: boolean; children?: ReactNode }) {
  const [open, setOpen] = useState(false);
  const logout = useMutation({ mutationFn: () => call('logout'), onSuccess: refresh });
  const item = 'flex w-full rounded-lg px-3 py-2 text-left font-medium hover:bg-muted';
  return (
    <div className="relative" onKeyDown={(e) => e.key === 'Escape' && (setOpen(false), e.stopPropagation())}>
      <button type="button" aria-label="More" aria-expanded={open} className={iconButton} onClick={() => setOpen(!open)}>
        <Ellipsis className="size-5" />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="box absolute top-10 right-0 z-20 w-52 p-1 [&_button]:w-full" onClick={() => setOpen(false)}>
            <button type="button" className={item} onClick={() => browser.runtime.openOptionsPage()}>
              Keys and settings
            </button>
            {children}
            <button type="button" className={item} onClick={openWelcome}>
              Set-up guide
            </button>
            {signedIn && (
              <button type="button" className={item} onClick={() => logout.mutate()}>
                Log out
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}

/** A screen's heading: a way back, or the logo on the first one. */
export function Bar({ title, back, children }: { title: string; back: () => void; children?: ReactNode }) {
  return (
    <div className="flex h-8 items-center gap-1">
      <button type="button" aria-label="Back" className={`${iconButton} -ml-1.5`} onClick={back}>
        <ArrowLeft className="size-5" />
      </button>
      <h1 className="flex-1 truncate text-base font-bold tracking-tight">{title}</h1>
      {children}
    </div>
  );
}

/**
 * The same panel in the popup, the side panel and the launcher on a page. It does only what belongs
 * beside a job posting; resumes, the tracker and plans live on the dashboard.
 */
export function Panel({ extra }: { extra?: ReactNode }) {
  const { data, error } = useAccount();
  const intro = useIntro();
  if (intro === undefined) return <div className="h-60" />;
  if (intro) {
    return (
      <div className="p-3" role="status" aria-label="Loading">
        <Stage className="h-60" size={112} />
      </div>
    );
  }

  const top = (
    <header className="flex h-8 items-center gap-2">
      <Logo size={26} motion="still" />
      <span className="flex-1 text-base font-extrabold tracking-tight">JumpJob</span>
      <button type="button" aria-label="Dashboard" title="Dashboard" className={iconButton} onClick={() => openDashboard('/dashboard')}>
        <House className="size-5" />
      </button>
      <Menu signedIn={Boolean(data?.signedIn)}>{extra}</Menu>
      {inFrame && (
        <button type="button" aria-label="Close" className={iconButton} onClick={closeFrame}>
          <X className="size-5" />
        </button>
      )}
    </header>
  );

  if (data?.signedIn) return <Craft account={data} top={top} />;
  return (
    <div className="space-y-4 p-4">
      {top}
      {error && (
        <>
          <Alert>{error.message}</Alert>
          <Button variant="outline" className="w-full" onClick={refresh}>
            Try again
          </Button>
        </>
      )}
      {!data && !error && (
        <div role="status" aria-label="Loading" className="skeleton space-y-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="bg-muted h-14 rounded-xl" />
          ))}
        </div>
      )}
      {data && <SignIn />}
    </div>
  );
}
