'use client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Download, ExternalLink } from 'lucide-react';
import { useParams, useRouter } from 'next/navigation';
import { useState } from 'react';
import { ApiError, describeError, MODE_LABELS, type ResumeContent } from '@jumpjob/shared';
import { api } from '@/api';
import { Badge } from '@/components/atoms/Badge';
import { Button, buttonLook, ButtonLink } from '@/components/atoms/Button';
import { Card } from '@/components/atoms/Card';
import { ResumeEditor, tidy } from '@/components/common/ResumeEditor';
import { Alert } from '@/components/molecules/Alert';
import { EmptyState } from '@/components/molecules/EmptyState';
import { Loader, useLoaded } from '@/components/molecules/Loader';
import { PageHeader } from '@/components/molecules/PageHeader';
import { PdfPreview } from '@/components/molecules/PdfPreview';
import { StatusSelect } from '@/components/molecules/StatusSelect';
import { useFeedback } from '@/context/Feedback';
import { fullDate, safeUrl, saveBlob } from '@/utils/format';

export default function Application() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const cache = useQueryClient();
  const { confirm, toast } = useFeedback();
  const [draft, setDraft] = useState<ResumeContent>();
  const [version, setVersion] = useState(0);

  const { data: wire, error, isFetching } = useQuery({
    queryKey: ['wire', id],
    queryFn: () => api.wire(id),
    // A result made a moment ago may still be on its way through the save queue.
    retry: (count, e) => count < 8 && e instanceof ApiError && e.status === 404,
    retryDelay: 1000,
  });

  const loaded = useLoaded(!!wire);
  const refreshList = () => cache.invalidateQueries({ queryKey: ['wires'] });
  const save = useMutation({
    mutationFn: (content: ResumeContent) => api.updateWire(id, { result: tidy(content) }),
    onSuccess: (next) => {
      cache.setQueryData(['wire', id], next);
      refreshList();
      setDraft(undefined);
      setVersion((v) => v + 1);
      toast('Changes saved.');
    },
  });
  const remove = useMutation({
    mutationFn: () => api.deleteWire(id),
    onSuccess: async () => {
      await refreshList();
      toast('Application deleted.');
      router.replace('/tracker');
    },
  });
  const download = useMutation({
    mutationFn: async () => saveBlob(await api.wirePdf(id), 'resume.pdf'),
  });

  if (!loaded || !wire) {
    if (wire || !error || isFetching) return <Loader action="print" label="Opening this application" />;
    return (
      <Card className="flex-1">
        <EmptyState
          title="Could not open this application"
          message={describeError(error)}
          action={<ButtonLink href="/tracker">All applications</ButtonLink>}
        />
      </Card>
    );
  }

  const { result } = wire;
  const keywords = result.jd?.keywords ?? [];
  const gaps = result.gaps ?? [];
  const matched = keywords.filter((k) => !gaps.includes(k));
  const check = result.verification;
  const failure = save.error || remove.error || download.error;
  const name = wire.title || 'Crafted resume';

  return (
    <>
      <PageHeader
        title={name}
        description={[wire.company, fullDate(wire.created_at)].filter(Boolean).join(' · ')}
        actions={
          <>
            <ButtonLink href="/tracker" variant="ghost">
              <ArrowLeft size={16} /> Tracker
            </ButtonLink>
            <StatusSelect id={wire.id} status={wire.status} label={name} className="!h-9" />
            {safeUrl(wire.job_url) && (
              <a
                href={safeUrl(wire.job_url)}
                target="_blank"
                rel="noreferrer noopener"
                className={buttonLook({ variant: 'outline' })}
              >
                <ExternalLink size={16} /> Job posting
              </a>
            )}
            <Button
              variant="destructive"
              busy={remove.isPending}
              onClick={async () => {
                const ok = await confirm({
                  title: 'Delete this application?',
                  message: 'It will leave your tracker.',
                  confirmLabel: 'Delete',
                });
                if (ok) remove.mutate();
              }}
            >
              Delete
            </Button>
            <Button variant="outline" onClick={() => setDraft(draft ? undefined : result)}>
              {draft ? 'Close editor' : 'Edit'}
            </Button>
            <Button busy={download.isPending} onClick={() => download.mutate()}>
              <Download size={16} /> Download PDF
            </Button>
          </>
        }
      />
      <Alert>{failure ? describeError(failure) : ''}</Alert>
      <div className="grid flex-1 gap-4 @4xl:grid-cols-[minmax(0,1fr)_360px]">
        {draft ? (
          <div className="space-y-4">
            <ResumeEditor value={draft} onChange={setDraft} />
            <Button busy={save.isPending} onClick={() => save.mutate(draft)}>
              Save changes
            </Button>
          </div>
        ) : (
          <Card title="Preview" className="min-h-[70vh]">
            <PdfPreview source={{ wireId: wire.id }} version={version} />
          </Card>
        )}

        <aside className="flex flex-col gap-4">
          {keywords.length > 0 && (
            <Card title="Keywords" description={`${matched.length} of ${keywords.length} found in your resume`} className="flex-1">
              <div className="flex flex-wrap gap-1.5">
                {matched.map((k) => (
                  <Badge key={k} tone="muted">
                    {k}
                  </Badge>
                ))}
                {gaps.map((k) => (
                  <Badge key={k} tone="dashed">
                    Missing: {k}
                  </Badge>
                ))}
              </div>
            </Card>
          )}
          {check && (
            <Card title="Truth check">
              <dl className="space-y-2">
                {[
                  ['Claims checked', check.checked],
                  ['Rejected and restored', check.rejected.length],
                  ['Flagged for you', check.flagged.length],
                ].map(([label, n]) => (
                  <div key={label} className="flex justify-between">
                    <dt className="text-muted-foreground">{label}</dt>
                    <dd className="font-medium tabular-nums">{n}</dd>
                  </div>
                ))}
              </dl>
            </Card>
          )}
          <Card title="Made with" className={keywords.length ? '' : 'flex-1'}>
            <p>
              {MODE_LABELS[wire.mode]} · {wire.model}
            </p>
          </Card>
        </aside>
      </div>
    </>
  );
}
