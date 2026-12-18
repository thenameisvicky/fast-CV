import { useMutation } from '@tanstack/react-query';
import { call } from '@/lib/rpc';
import { Alert, Button, control, Empty, Field } from './atoms';
import { openDashboard, readPdf, refresh, type Account } from './data';

export function ResumeTab({ account }: { account: Account }) {
  const { resumes, templates, prefs } = account;
  const current = resumes.find((r) => r.id === prefs.resumeId);
  const act = useMutation({ mutationFn: (task: () => Promise<unknown>) => task(), onSuccess: refresh });
  const take = (file?: File) => file && act.mutate(async () => call('importResume', await readPdf(file)));

  return (
    <div className="space-y-3">
      {current ? (
        <>
          <Field label="Resume to craft from">
            <select className={control} value={current.id} onChange={(e) => act.mutate(() => call('choose', { resumeId: e.target.value }))}>
              {resumes.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </Field>
          <section aria-label="Preview" className="max-h-64 space-y-2 overflow-y-auto rounded-lg border p-3">
            <p className="font-semibold">{current.content.name}</p>
            {current.content.summary && <p>{current.content.summary.text}</p>}
            {current.content.experience?.map((e) => (
              <div key={e.id}>
                <p className="font-medium">
                  {e.role}, {e.org}
                </p>
                <ul className="text-muted-foreground list-disc pl-4">
                  {e.bullets.map((b) => (
                    <li key={b.id}>{b.text}</li>
                  ))}
                </ul>
              </div>
            ))}
          </section>
          <Button variant="outline" className="w-full" onClick={() => openDashboard(`/resumes/${current.id}`)}>
            Edit on the web
          </Button>
        </>
      ) : (
        <Empty title="No resume yet">Import your PDF, or start from a template.</Empty>
      )}
      <Field label={act.isPending ? 'Working…' : 'Import a PDF (under 7 MB)'}>
        <input type="file" accept="application/pdf" disabled={act.isPending} onChange={(e) => take(e.target.files?.[0])} />
      </Field>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-muted-foreground">Templates:</span>
        {templates.map((t) => (
          <Button key={t.id} variant="outline" onClick={() => act.mutate(() => call('useTemplate', t.id))}>
            {t.name}
          </Button>
        ))}
      </div>
      <Alert>{act.error?.message}</Alert>
    </div>
  );
}
