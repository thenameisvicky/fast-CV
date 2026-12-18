import { useMutation } from '@tanstack/react-query';
import { browser } from '#imports';
import { useEffect, useState } from 'react';
import { MAX_JOB_CHARS } from '@jumpjob/shared';
import type { Vendor } from '@jumpjob/shared';
import { call } from '@/lib/rpc';
import type { Mode } from '@/lib/store';
import { Alert, Button, control, cx, Field } from './atoms';
import { downloadPdf, openDashboard, refresh, useCraft, type Account } from './data';

const MODES: { id: Mode; label: string }[] = [
  { id: 'managed', label: 'Managed' },
  { id: 'byo', label: 'Own key' },
  { id: 'local', label: 'Local' },
];

export function CraftTab({ account }: { account: Account }) {
  const { prefs, me, models } = account;
  const [job, setJob] = useState('');
  const [page, setPage] = useState<{ url: string; how: string }>();
  const craft = useCraft();
  const locked = !me.is_paid && me.credits_left === 0;
  const mode: Mode = prefs.mode === 'managed' && locked ? 'local' : prefs.mode;
  const running = craft?.status === 'running';

  const read = useMutation({
    mutationFn: () => call('readPage'),
    onSuccess: (found) => {
      if (!found.text) return;
      setJob(found.text);
      setPage(found);
    },
  });
  // Fill the box from the page the panel was opened on.
  useEffect(() => read.mutate(), []);

  const choose = useMutation({
    mutationFn: (patch: Parameters<typeof call<'choose'>>[1]) => call('choose', patch),
    onSuccess: refresh,
  });
  const start = useMutation({
    mutationFn: () =>
      call('craft', { resumeId: prefs.resumeId!, jobText: job, jobUrl: page?.url, mode }),
  });
  const download = useMutation({ mutationFn: () => downloadPdf(craft?.wireId) });
  useEffect(() => {
    if (craft?.status === 'done') void refresh();
  }, [craft?.status, craft?.startedAt]);

  const run = craft?.status === 'done' ? craft.run : undefined;
  const problem = start.error?.message || (craft?.status === 'failed' ? craft.error : '') || download.error?.message;

  return (
    <div className="space-y-3">
      <Field label="Job description">
        <textarea
          value={job}
          onChange={(e) => setJob(e.target.value)}
          maxLength={MAX_JOB_CHARS}
          placeholder="Select it on the page, or paste it here"
          className={cx(control, 'h-32 py-2')}
        />
      </Field>
      <div className="text-muted-foreground flex items-center justify-between gap-2 text-xs">
        <span>
          {job.length.toLocaleString()} / {MAX_JOB_CHARS.toLocaleString()}
          {page?.how && ` · from ${page.how}`}
        </span>
        <Button variant="ghost" onClick={() => read.mutate()}>
          Read from page
        </Button>
      </div>
      <Alert>{read.error?.message}</Alert>

      <div role="radiogroup" aria-label="Mode" className="bg-muted grid grid-cols-3 gap-1 rounded-lg p-1">
        {MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            role="radio"
            aria-checked={mode === m.id}
            disabled={m.id === 'managed' && locked}
            title={m.id === 'managed' && locked ? 'Needs a plan or credits' : undefined}
            onClick={() => choose.mutate({ mode: m.id })}
            className={cx(
              'rounded-md py-1 font-medium disabled:cursor-not-allowed disabled:opacity-50',
              mode === m.id ? 'bg-background shadow-xs' : 'text-muted-foreground',
            )}
          >
            {m.label}
          </button>
        ))}
      </div>

      {mode === 'managed' && (
        <Field label="Model">
          <select className={control} value={prefs.managedModelId ?? ''} onChange={(e) => choose.mutate({ managedModelId: e.target.value })}>
            {models.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label} · {m.credit_multiplier} credit{m.credit_multiplier === 1 ? '' : 's'}
              </option>
            ))}
          </select>
        </Field>
      )}
      {mode === 'byo' && (
        <Field label="Provider">
          <select className={control} value={prefs.vendor} onChange={(e) => choose.mutate({ vendor: e.target.value as Vendor })}>
            <option value="gemini">Gemini</option>
            <option value="openai">OpenAI</option>
            <option value="anthropic">Anthropic</option>
          </select>
        </Field>
      )}
      {mode === 'byo' && !prefs.hasKey && (
        <Button variant="outline" className="w-full" onClick={() => browser.runtime.openOptionsPage()}>
          Add your {prefs.vendor} key
        </Button>
      )}

      <Alert>{problem}</Alert>
      <Button
        className="w-full"
        disabled={running || !prefs.resumeId || (mode === 'byo' && !prefs.hasKey)}
        onClick={() => start.mutate()}
      >
        {running ? `${craft.stage}…` : 'Craft resume'}
      </Button>
      {!prefs.resumeId && <p className="text-muted-foreground">Add a resume in the Resume tab first.</p>}

      {run && (
        <section aria-label="Result" className="space-y-2 rounded-lg border p-3">
          <p className="font-semibold">{run.jd?.title || 'Your crafted resume'}</p>
          <p className="text-muted-foreground">
            {run.jd?.company ? `${run.jd.company} · ` : ''}
            {run.gaps?.length ?? 0} missing keywords
            {run.verification ? ` · ${run.verification.rejected.length} claims rejected` : ''}
          </p>
          <Alert>{craft?.notSaved && `Not saved: ${craft.notSaved}`}</Alert>
          <div className="flex gap-2">
            <Button onClick={() => download.mutate()} disabled={download.isPending}>
              Download PDF
            </Button>
            {craft?.wireId && (
              <Button variant="outline" onClick={() => openDashboard(`/tracker/${craft.wireId}`)}>
                Edit on the web
              </Button>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
