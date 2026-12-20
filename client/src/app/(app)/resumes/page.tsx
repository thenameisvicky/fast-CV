'use client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { describeError, planOf, type Resume } from '@jumpjob/shared';
import { api } from '@/api';
import { useMe, useResumes } from '@/api/queries';
import { Button } from '@/components/atoms/Button';
import { Card } from '@/components/atoms/Card';
import { Alert } from '@/components/molecules/Alert';
import { Loader, useLoaded } from '@/components/molecules/Loader';
import { PageHeader } from '@/components/molecules/PageHeader';
import { PdfDrop } from '@/components/molecules/PdfDrop';
import { ResumeSheet } from '@/components/molecules/ResumeSheet';
import { useFeedback } from '@/context/Feedback';
import { fullDate, saveBlob } from '@/utils/format';

export default function Resumes() {
  const router = useRouter();
  const cache = useQueryClient();
  const { data: resumes, error } = useResumes();
  const { data: me } = useMe();
  const { confirm, toast } = useFeedback();
  const loaded = useLoaded(!!resumes && !!me);
  const open = (id: string) => router.push(`/resumes/${id}`);

  const action = useMutation({
    mutationFn: (task: () => Promise<unknown>) => task(),
    onSettled: () => cache.invalidateQueries({ queryKey: ['resumes'] }),
  });

  if (error) return <Alert>{describeError(error)}</Alert>;
  if (!loaded || !resumes || !me) return <Loader action="pack" label="Getting your resumes" />;
  const own = resumes.filter((r) => !r.is_template);
  const limit = planOf(me.is_paid ? me.plan : 'free').limits.versions;
  const full = own.length >= limit;

  const copy = (r: Resume, name: string) =>
    action.mutate(async () => open((await api.createResume(name, r.content)).id));

  async function remove(r: Resume) {
    if (!(await confirm({ title: 'Delete this resume?', message: r.name, confirmLabel: 'Delete' }))) return;
    action.mutate(async () => {
      await api.deleteResume(r.id);
      toast('Resume deleted.');
    });
  }

  return (
    <>
      <PageHeader title="Resumes" description={`${own.length} of ${limit} versions used${full ? '. Delete one to add another.' : ''}`} />
      <Alert>{action.error ? describeError(action.error) : ''}</Alert>
      {/* wrapping tiles that grow, so any number of them covers the page */}
      <div className="flex flex-1 flex-wrap gap-4">
        {own.map((r) => (
          <Card
            key={r.id}
            title={r.name}
            description={`Changed ${fullDate(r.updated_at)}`}
            className="min-h-96 flex-1 basis-80"
          >
            <ResumeSheet content={r.content} />
            <div className="flex flex-wrap gap-2 pt-3">
              <Button size="sm" onClick={() => open(r.id)}>
                Edit
              </Button>
              <Button size="sm" variant="outline" disabled={full} onClick={() => copy(r, `${r.name} (copy)`)}>
                Duplicate
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => action.mutate(async () => saveBlob(await api.pdf(r.content), 'resume.pdf'))}
              >
                PDF
              </Button>
              <Button size="sm" variant="destructive" onClick={() => remove(r)}>
                Delete
              </Button>
            </div>
          </Card>
        ))}
        {!full && (
          <Card title="Add a resume" className="min-h-96 flex-1 basis-80">
            <div className="flex flex-1 flex-col gap-3">
              <PdfDrop onImported={(r) => open(r.id)} />
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-muted-foreground">Or start from a template:</span>
                {resumes
                  .filter((r) => r.is_template)
                  .map((t) => (
                    <Button key={t.id} size="sm" variant="outline" onClick={() => copy(t, 'My resume')}>
                      {t.name}
                    </Button>
                  ))}
              </div>
            </div>
          </Card>
        )}
      </div>
    </>
  );
}
