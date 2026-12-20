import { useQuery } from '@tanstack/react-query';
import { Check, Puzzle } from 'lucide-react';
import { browser } from '#imports';
import type { ReactNode } from 'react';
import { Button, cx, Logo, Stage } from '@/ui/atoms';
import { openDashboard, useAccount } from '@/ui/data';
import { mount } from '@/ui/mount';
import { SignIn } from '@/ui/SignIn';

const BOARDS = [
  { name: 'LinkedIn', url: 'https://www.linkedin.com/jobs/' },
  { name: 'Naukri', url: 'https://www.naukri.com/' },
  { name: 'Indeed', url: 'https://www.indeed.com/' },
  { name: 'Wellfound', url: 'https://wellfound.com/jobs' },
];

/** True once the icon is pinned; undefined where the browser does not say. */
const usePinned = () =>
  useQuery({
    queryKey: ['pinned'],
    queryFn: async () => (await browser.action.getUserSettings?.())?.isOnToolbar ?? null,
    refetchInterval: 1000,
  }).data;

/** A set-up step. It ticks itself when the thing is really done, and opens when its turn comes. */
function Step({ number, title, done, open, children }: { number: number; title: string; done: boolean; open: boolean; children: ReactNode }) {
  return (
    <li className={cx('rounded-xl border-[1.5px] p-4 transition-[border-color,box-shadow] duration-300', open ? 'box' : 'border-foreground/25')} aria-current={open ? 'step' : undefined}>
      <div className="flex items-center gap-3">
        <span
          className={cx(
            'grid size-8 shrink-0 place-items-center rounded-lg border-[1.5px] font-bold',
            done ? 'border-primary bg-primary text-primary-foreground' : open ? 'bg-gold border-foreground' : 'border-foreground/25 text-muted-foreground',
          )}
        >
          {done ? <Check className="size-5" strokeWidth={3} aria-label="Done" /> : number}
        </span>
        <h2 className={cx('text-base font-bold tracking-tight', !open && !done && 'text-muted-foreground')}>{title}</h2>
      </div>
      {open && <div className="screen mt-4 space-y-3 pl-11">{children}</div>}
    </li>
  );
}

function Welcome() {
  const { data } = useAccount();
  const pinned = usePinned();
  const signedIn = Boolean(data?.signedIn);
  const hasResume = Boolean(data?.signedIn && data.resumes.length);
  // pinning helps but nothing depends on it, so it never blocks the next step
  const current = !signedIn ? 2 : !hasResume ? 3 : 4;

  return (
    <main className="mx-auto grid min-h-screen max-w-5xl items-center gap-8 p-6 md:grid-cols-[1fr_1.1fr]">
      <Stage size={180} className="min-h-72 md:h-[560px]">
        <p className="absolute bottom-6 left-6 text-3xl leading-none font-extrabold tracking-tight">
          Pack one resume.
          <br />
          Land on any job.
        </p>
      </Stage>
      <div className="space-y-5">
        <h1 className="flex items-center gap-3 text-2xl font-extrabold tracking-tight">
          <Logo size={34} motion="still" /> {current === 4 ? "You're set" : 'Three things and you’re set'}
        </h1>
        <ol className="space-y-3.5">
          <Step number={1} title="Pin JumpJob to the toolbar" done={pinned === true} open={pinned === false}>
            <p>
              Click <Puzzle className="inline size-4 align-text-bottom" aria-label="the puzzle icon" /> at the top right of the browser, then the pin beside
              JumpJob.
            </p>
          </Step>
          <Step number={2} title={data?.signedIn ? `Signed in as ${data.me.email}` : 'Your account'} done={signedIn} open={Boolean(data) && current === 2}>
            <SignIn />
          </Step>
          <Step number={3} title="Add your resume" done={hasResume} open={current === 3}>
            <p>Upload the PDF once on the dashboard. Every job is crafted from it, and nothing is made up.</p>
            <Button onClick={() => openDashboard('/resumes')}>Add a resume</Button>
          </Step>
          {current === 4 && (
            <li className="box screen space-y-3 p-4">
              <h2 className="text-base font-bold tracking-tight">Open a job post</h2>
              <p>The suitcase sits at the bottom left of the page. Click it.</p>
              <div className="grid grid-cols-2 gap-3">
                {BOARDS.map((b) => (
                  <Button key={b.name} variant="outline" onClick={() => void browser.tabs.create({ url: b.url })}>
                    {b.name}
                  </Button>
                ))}
              </div>
            </li>
          )}
        </ol>
      </div>
    </main>
  );
}

mount(<Welcome />);
