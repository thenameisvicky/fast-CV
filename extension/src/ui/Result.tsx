import { useMutation } from '@tanstack/react-query';
import { Check, Download, Send, SquarePen } from 'lucide-react';
import { call } from '@/lib/rpc';
import type { Craft } from '@/lib/store';
import { Alert, Button, cx } from './atoms';
import { downloadPdf, openDashboard } from './data';

/** What was crafted for this job, and the few things to do with it here. */
export function Result({ craft }: { craft: Craft }) {
  const run = craft.run!;
  const keywords = run.jd?.keywords ?? [];
  const missing = new Set(run.gaps ?? []);
  const download = useMutation({ mutationFn: () => downloadPdf(craft.wireId) });
  const applied = useMutation({ mutationFn: () => call('setStatus', craft.wireId!, 'applied') });
  const report = run.verification;

  return (
    <section aria-label="Result" className="space-y-4">
      <div className="box overflow-hidden">
        <div className="bg-primary text-primary-foreground p-3.5">
          <p className="text-lg leading-tight font-extrabold tracking-tight">{run.jd?.title || 'Your crafted resume'}</p>
          {run.jd?.company && <p className="opacity-85">{run.jd.company}</p>}
        </div>
        {keywords.length > 0 && (
          <div className="border-foreground/40 space-y-2.5 border-t-[1.5px] border-dashed p-3.5">
            <p className="font-semibold">
              {keywords.length - missing.size} of {keywords.length} keywords are in your resume
            </p>
            <ul aria-label="Keywords" className="flex max-h-36 flex-wrap gap-1.5 overflow-y-auto">
              {[...keywords].sort((a, b) => Number(missing.has(a)) - Number(missing.has(b))).map((k) => (
                <li
                  key={k}
                  className={cx(
                    'flex items-center gap-1 rounded-md border-[1.5px] px-1.5 py-0.5 text-xs font-medium',
                    missing.has(k) ? 'text-muted-foreground border-foreground/30 border-dashed' : 'border-primary text-primary',
                  )}
                >
                  {!missing.has(k) && <Check className="size-3" strokeWidth={3} aria-hidden />}
                  {k}
                  {missing.has(k) && <span className="sr-only"> (missing)</span>}
                </li>
              ))}
            </ul>
          </div>
        )}
        {report && report.rejected.length + report.flagged.length > 0 && (
          <p className="text-muted-foreground border-foreground/40 border-t-[1.5px] border-dashed px-3.5 py-2.5 text-xs">
            {report.rejected.length} lines went back to your own words, {report.flagged.length} to double-check.
          </p>
        )}
      </div>
      <Alert>{(craft.notSaved && `Not saved: ${craft.notSaved}`) || download.error?.message || applied.error?.message}</Alert>
      <Button className="h-12 w-full text-base" onClick={() => download.mutate()} disabled={download.isPending}>
        <Download className="size-5" aria-hidden /> {download.isPending ? 'Printing the PDF…' : 'Download PDF'}
      </Button>
      {craft.wireId && (
        <div className="grid grid-cols-2 gap-3">
          <Button variant="outline" onClick={() => applied.mutate()} disabled={applied.isPending || applied.isSuccess}>
            {applied.isSuccess ? <Check className="size-4" aria-hidden /> : <Send className="size-4" aria-hidden />}
            {applied.isSuccess ? 'Applied' : 'I applied'}
          </Button>
          <Button variant="outline" onClick={() => openDashboard(`/tracker/${craft.wireId}`)}>
            <SquarePen className="size-4" aria-hidden /> Edit
          </Button>
        </div>
      )}
    </section>
  );
}
