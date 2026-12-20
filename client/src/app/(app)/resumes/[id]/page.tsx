'use client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { ApiError, describeError, type Resume } from '@jumpjob/shared';
import { api } from '@/api';
import { Button, ButtonLink } from '@/components/atoms/Button';
import { Card } from '@/components/atoms/Card';
import { Input } from '@/components/atoms/Input';
import { ResumeEditor, tidy } from '@/components/common/ResumeEditor';
import { Alert } from '@/components/molecules/Alert';
import { Field } from '@/components/molecules/Field';
import { Loader, useLoaded } from '@/components/molecules/Loader';
import { PageHeader } from '@/components/molecules/PageHeader';
import { PdfPreview } from '@/components/molecules/PdfPreview';

function Editor({ resume }: { resume: Resume }) {
  const cache = useQueryClient();
  const [name, setName] = useState(resume.name);
  const [content, setContent] = useState(resume.content);
  const [printed, setPrinted] = useState({ version: 0, content: resume.content });
  const save = useMutation({
    mutationFn: async () => {
      const clean = tidy(content);
      await api.updateResume(resume.id, name, clean);
      return clean;
    },
    onSuccess: (clean) => {
      setPrinted((p) => ({ version: p.version + 1, content: clean }));
      cache.invalidateQueries({ queryKey: ['resumes'] });
    },
  });
  const error = save.error;
  const details =
    error instanceof ApiError
      ? Object.entries(error.fields).map(([k, v]) => `${k}: ${v}`)
      : [];

  return (
    <>
      <PageHeader
        title={name || 'Resume'}
        description="Save to refresh the preview"
        actions={
          <>
            <ButtonLink href="/resumes" variant="ghost">
              <ArrowLeft size={16} /> Resumes
            </ButtonLink>
            <Button busy={save.isPending} onClick={() => save.mutate()}>
              {save.isSuccess ? 'Saved ✓' : 'Save'}
            </Button>
          </>
        }
      />
      <Alert>{error ? [describeError(error), ...details].join('. ') : ''}</Alert>
      <div className="grid items-start gap-4 @5xl:grid-cols-2">
        <div className="space-y-4" onInput={() => save.reset()}>
          <Card>
            <Field label="Title" hint="Only you see this">
              <Input value={name} maxLength={100} onChange={(e) => setName(e.target.value)} />
            </Field>
          </Card>
          <ResumeEditor
            value={content}
            onChange={(next) => {
              setContent(next);
              save.reset();
            }}
          />
        </div>
        <Card title="Preview" className="min-h-[70vh] @5xl:sticky @5xl:top-4 @5xl:h-[calc(100dvh-7rem)]">
          <PdfPreview source={{ run: printed.content }} version={printed.version} />
        </Card>
      </div>
    </>
  );
}

export default function ResumePage() {
  const { id } = useParams<{ id: string }>();
  const { data, error } = useQuery({
    queryKey: ['resume', id],
    queryFn: () => api.resume(id),
    // The editor keeps its own copy, so it must start from a fresh one.
    gcTime: 0,
  });
  const loaded = useLoaded(!!data);
  if (error) return <Alert>{describeError(error)}</Alert>;
  return loaded && data ? <Editor resume={data} /> : <Loader action="print" label="Opening this resume" />;
}
