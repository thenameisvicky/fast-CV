import { useMutation } from '@tanstack/react-query';
import { Check, Cpu, FileText, RotateCw } from 'lucide-react';
import { browser } from '#imports';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { MAX_JOB_CHARS, MIN_JOB_CHARS, type Vendor } from '@jumpjob/shared';
import { call } from '@/lib/rpc';
import type { Craft as Saved, Mode } from '@/lib/store';
import { Alert, Button, Chip, Choice, control, cx, Row, Stage } from './atoms';
import { openDashboard, refresh, refreshChoices, useCraft, type Account } from './data';
import { Bar } from './Panel';
import { Result } from './Result';

const VENDORS: Record<Vendor, string> = { gemini: 'Gemini', openai: 'OpenAI', anthropic: 'Anthropic' };

type Screen = 'home' | 'job' | 'resume' | 'model' | 'result';
type Page = { title: string; url: string };

const host = (url: string) => new URL(url).hostname.replace(/^www\./, '');
const words = (text: string) => text.split(/\s+/).filter(Boolean).length;

/** The job, drawn as the luggage tag this resume is being packed for. */
function JobTag({ job, page, reading, onClick }: { job: string; page?: Page; reading: boolean; onClick: () => void }) {
  const ready = job.trim().length >= MIN_JOB_CHARS;
  return (
    <button type="button" onClick={onClick} className="box box-press flex w-full overflow-hidden text-left">
      <span className={cx('grid w-9 shrink-0 place-items-center', ready ? 'bg-gold' : 'bg-muted')}>
        <span className="border-foreground bg-background size-3.5 rounded-full border-[1.5px]" />
      </span>
      <span className="border-foreground/40 flex min-w-0 flex-1 flex-col gap-1 border-l-[1.5px] border-dashed p-3">
        <span className="line-clamp-2 text-base leading-snug font-bold tracking-tight">
          {reading ? 'Reading this page…' : ready ? (page?.title ?? 'The job you pasted') : 'No job on this page'}
        </span>
        <span className="text-muted-foreground flex justify-between gap-2 text-xs">
          <span className="truncate">
            {ready ? `${page ? `${host(page.url)} · ` : ''}${words(job).toLocaleString()} words` : 'Open a job post, or paste one here'}
          </span>
          <span className="text-foreground shrink-0 font-semibold underline underline-offset-2">{ready ? 'Check it' : 'Paste'}</span>
        </span>
      </span>
    </button>
  );
}

/** What the background is doing right now. Own-key runs report each step, managed ones do not. */
function Working({ craft }: { craft: Saved }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const stage = craft.stage ?? 'Starting';
  const at = stage.startsWith('Checking') ? 2 : stage.startsWith('Writing') ? 1 : 0;
  const steps = craft.mode === 'managed' ? [stage] : ['Read the job', at === 1 ? stage : 'Write each part', 'Check it against your resume'];
  return (
    <div className="space-y-4 p-3">
      {/* the job goes in, the parts are written, the page comes out */}
      <Stage action={craft.mode === 'managed' || at === 1 ? 'craft' : at === 0 ? 'pack' : 'print'} className="h-52" size={104}>
        <span className="absolute right-3 bottom-2 text-xs tabular-nums opacity-70">
          {Math.max(0, Math.round((now - craft.startedAt) / 1000))}s
        </span>
      </Stage>
      <h1 className="line-clamp-2 px-1 text-base font-bold tracking-tight">{craft.jobTitle ?? 'Crafting your resume'}</h1>
      <ol aria-live="polite" className="box divide-y-[1.5px]">
        {steps.map((step, i) => {
          const done = craft.mode !== 'managed' && i < at;
          const active = craft.mode === 'managed' || i === at;
          return (
            <li key={i} className={cx('flex items-center gap-3 px-3 py-2.5 transition-colors duration-300', active ? 'font-semibold' : 'text-muted-foreground')}>
              <span className={cx('grid size-5 shrink-0 place-items-center rounded-md border-[1.5px] transition-colors duration-300', done ? 'bg-primary text-primary-foreground border-primary' : active ? 'border-foreground bg-gold' : 'border-foreground/25')}>
                {done && <Check className="pop size-3.5" strokeWidth={3} aria-hidden />}
              </span>
              <span className="truncate">{step}</span>
            </li>
          );
        })}
      </ol>
      <p className="text-muted-foreground px-1 pb-1 text-xs">You can close this. It keeps working and will be here when you come back.</p>
    </div>
  );
}

export function Craft({ account, top }: { account: Account; top: ReactNode }) {
  const { prefs, me, models, resumes } = account;
  const [job, setJob] = useState('');
  const [page, setPage] = useState<Page>();
  const [screen, setScreen] = useState<Screen>('home');
  const moved = useRef(false);
  const craft = useCraft();
  const locked = !me.is_paid && me.credits_left === 0;
  const mode: Mode = prefs.mode === 'managed' && locked ? 'local' : prefs.mode;
  const running = craft?.status === 'running';
  const go = (next: Screen) => {
    moved.current = true;
    setScreen(next);
  };
  const home = () => go('home');

  const read = useMutation({
    mutationFn: () => call('readPage'),
    onSuccess: (found) => {
      if (!found.text) return;
      setJob(found.text);
      setPage(found);
    },
  });
  // Fill the job from the page the panel was opened on.
  useEffect(() => read.mutate(), []);

  const choose = useMutation({
    mutationFn: (patch: Parameters<typeof call<'choose'>>[1]) => call('choose', patch),
    onSuccess: refreshChoices,
  });
  const start = useMutation({
    mutationFn: () => call('craft', { resumeId: prefs.resumeId!, jobText: job, jobUrl: page?.url, jobTitle: page?.title, mode }),
  });

  // A craft that finishes while you watch opens its result. An older one waits on the first screen.
  const before = useRef<Saved['status']>(undefined);
  useEffect(() => {
    if (craft?.status === 'done') {
      if (before.current === 'running') go('result');
      void refresh();
    }
    before.current = craft?.status;
  }, [craft?.status, craft?.startedAt]);

  if (running) {
    return (
      <div key="working" className="screen">
        <Working craft={craft} />
      </div>
    );
  }

  const resume = resumes.find((r) => r.id === prefs.resumeId);
  const model = models.find((m) => m.id === prefs.managedModelId) ?? models[0];
  const needsKey = mode === 'byo' && !prefs.hasKey;
  const engine = { managed: model?.label ?? 'Managed', byo: `Your ${VENDORS[prefs.vendor]} key`, local: 'Local model' }[mode];
  const move = screen === 'home' ? (moved.current ? 'screen-back' : '') : 'screen';

  if (screen === 'result' && craft?.run) {
    return (
      <div key="result" className={cx('space-y-4 p-4', move)}>
        <Bar title="Packed and ready" back={home} />
        <Result craft={craft} />
      </div>
    );
  }

  if (screen === 'job') {
    return (
      <div key="job" className={cx('space-y-3 p-4', move)}>
        <Bar title="The job" back={home}>
          <Button variant="outline" className="h-8! text-xs" disabled={read.isPending} onClick={() => read.mutate()}>
            <RotateCw className={cx('size-3.5', read.isPending && 'animate-spin')} aria-hidden /> Read page
          </Button>
        </Bar>
        <textarea
          aria-label="Job description"
          value={job}
          onChange={(e) => setJob(e.target.value)}
          maxLength={MAX_JOB_CHARS}
          placeholder="Paste the job description here, or select it on the page and press Read page."
          className={cx(control, 'h-72 resize-none rounded-xl py-2.5 leading-relaxed')}
        />
        <Alert>{read.error?.message}</Alert>
        <Button className="w-full" onClick={home}>
          Use this job
        </Button>
      </div>
    );
  }

  if (screen === 'resume') {
    return (
      <div key="resume" className={cx('space-y-3 p-4', move)}>
        <Bar title="Which resume?" back={home} />
        <div role="radiogroup" aria-label="Resume" className="-mx-1 max-h-80 space-y-2.5 overflow-y-auto px-1 pb-1">
          {resumes.map((r) => (
            <Choice key={r.id} label={r.name} checked={r.id === prefs.resumeId} onClick={() => choose.mutate({ resumeId: r.id }, { onSuccess: home })} />
          ))}
        </div>
        <Button variant="outline" className="w-full" onClick={() => openDashboard('/resumes')}>
          Add or edit resumes
        </Button>
      </div>
    );
  }

  if (screen === 'model') {
    return (
      <div key="model" className={cx('space-y-3 p-4', move)}>
        <Bar title="Who writes it?" back={home} />
        <div role="radiogroup" aria-label="Mode" className="space-y-2.5">
          <Choice
            label="Managed"
            text={locked ? 'Needs a plan or credits' : 'We run the model, you spend credits'}
            checked={mode === 'managed'}
            disabled={locked}
            onClick={() => choose.mutate({ mode: 'managed' })}
            chip={<Chip>{me.credits_left} left</Chip>}
          />
          <Choice label="Own key" text="Your key, kept in this browser" checked={mode === 'byo'} onClick={() => choose.mutate({ mode: 'byo' })} />
          <Choice label="Local" text="Ollama on your computer" checked={mode === 'local'} onClick={() => choose.mutate({ mode: 'local' })} />
        </div>
        {mode === 'managed' && (
          <select aria-label="Model" className={control} value={model?.id ?? ''} onChange={(e) => choose.mutate({ managedModelId: e.target.value })}>
            {models.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label} · {m.credit_multiplier} credit{m.credit_multiplier === 1 ? '' : 's'}
              </option>
            ))}
          </select>
        )}
        {mode === 'byo' && (
          <select aria-label="Provider" className={control} value={prefs.vendor} onChange={(e) => choose.mutate({ vendor: e.target.value as Vendor })}>
            {Object.entries(VENDORS).map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
        )}
        {locked && (
          <Button variant="outline" className="w-full" onClick={() => openDashboard('/plan')}>
            See plans
          </Button>
        )}
        {mode !== 'managed' && (
          <Button variant={needsKey ? 'default' : 'outline'} className="w-full" onClick={() => browser.runtime.openOptionsPage()}>
            {needsKey ? `Add your ${VENDORS[prefs.vendor]} key` : mode === 'byo' ? 'Change keys' : 'Local model settings'}
          </Button>
        )}
      </div>
    );
  }

  const ready = job.trim().length >= MIN_JOB_CHARS;
  const problem = start.error?.message || (craft?.status === 'failed' && craft.error) || choose.error?.message;
  return (
    <div key="home" className={cx('space-y-4 p-4', move)}>
      {top}
      <div className="space-y-3">
        <JobTag job={job} page={page} reading={read.isPending} onClick={() => go('job')} />
        {resume ? (
          <Row icon={FileText} label="Resume" value={resume.name} onClick={() => go('resume')} />
        ) : (
          <Row icon={FileText} label="Add your resume" chip={<Chip tone="gold">Needed</Chip>} onClick={() => openDashboard('/resumes')} />
        )}
        <Row
          icon={Cpu}
          label="Written by"
          value={engine}
          chip={needsKey ? <Chip tone="gold">Needs key</Chip> : mode === 'managed' && <Chip>{me.credits_left} credits</Chip>}
          onClick={() => go('model')}
        />
      </div>
      <Alert>{problem}</Alert>
      <Button className="h-12 w-full text-base" disabled={!ready || !resume || needsKey || start.isPending} onClick={() => start.mutate()}>
        Craft resume
      </Button>
      {craft?.status === 'done' && craft.run && (
        <button type="button" className="hover:bg-muted flex w-full items-center gap-2 rounded-lg transition-colors px-2 py-1.5 text-left" onClick={() => go('result')}>
          <Check className="text-primary size-4 shrink-0" strokeWidth={3} aria-hidden />
          <span className="min-w-0 flex-1 truncate">
            Last one: {[craft.run.jd?.title, craft.run.jd?.company].filter(Boolean).join(', ') || 'your crafted resume'}
          </span>
          <span className="font-semibold underline underline-offset-2">Open</span>
        </button>
      )}
    </div>
  );
}
