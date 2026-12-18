import { useMutation } from '@tanstack/react-query';
import { call } from '@/lib/rpc';
import type { Craft } from '@/lib/store';
import { Alert, Button } from './atoms';
import { downloadPdf, openDashboard } from './data';

/** What was crafted for this job, and the few things to do with it here. */
export function Result({ craft }: { craft: Craft }) {
  const run = craft.run!;
  const keywords = run.jd?.keywords ?? [];
  const missing = run.gaps ?? [];
  const download = useMutation({ mutationFn: () => downloadPdf(craft.wireId) });
  const applied = useMutation({ mutationFn: () => call('setStatus', craft.wireId!, 'applied') });

  return (
    <section aria-label="Result" className="space-y-3 rounded-lg border p-3">
      <div>
        <p className="font-semibold">{run.jd?.title || 'Your crafted resume'}</p>
        {run.jd?.company && <p className="text-muted-foreground">{run.jd.company}</p>}
      </div>
      {keywords.length > 0 && (
        <div className="space-y-1.5">
          <p>
            {keywords.length - missing.length} of {keywords.length} keywords are in your resume
          </p>
          {missing.length > 0 && (
            <ul aria-label="Missing keywords" className="flex flex-wrap gap-1.5">
              {missing.map((k) => (
                <li key={k} className="rounded-md border border-dashed px-2 py-0.5 text-xs">
                  {k}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      {run.verification && run.verification.rejected.length + run.verification.flagged.length > 0 && (
        <p className="text-muted-foreground text-xs">
          {run.verification.rejected.length} unsupported lines restored, {run.verification.flagged.length} flagged for
          you to check.
        </p>
      )}
      <Alert>{(craft.notSaved && `Not saved: ${craft.notSaved}`) || download.error?.message || applied.error?.message}</Alert>
      <Button className="w-full" onClick={() => download.mutate()} disabled={download.isPending}>
        Download PDF
      </Button>
      {craft.wireId && (
        <div className="grid grid-cols-2 gap-2">
          <Button variant="outline" onClick={() => applied.mutate()} disabled={applied.isPending || applied.isSuccess}>
            {applied.isSuccess ? 'Marked applied ✓' : 'Mark as applied'}
          </Button>
          <Button variant="outline" onClick={() => openDashboard(`/tracker/${craft.wireId}`)}>
            Edit on the web
          </Button>
        </div>
      )}
    </section>
  );
}
