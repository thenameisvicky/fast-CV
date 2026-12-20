'use client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Sparkles } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { ApiError, describeError, MAX_JOB_CHARS } from '@jumpjob/shared';
import { api } from '@/api';
import { useMe, useModels, useResumes } from '@/api/queries';
import { Button, ButtonLink } from '@/components/atoms/Button';
import { Card } from '@/components/atoms/Card';
import { Input, Select, Textarea } from '@/components/atoms/Input';
import { Alert } from '@/components/molecules/Alert';
import { Field } from '@/components/molecules/Field';
import { Loader, useLoaded } from '@/components/molecules/Loader';
import { PageHeader } from '@/components/molecules/PageHeader';
import { ResumeSheet } from '@/components/molecules/ResumeSheet';
import { cx } from '@/utils/format';

export default function Craft() {
  const router = useRouter();
  const cache = useQueryClient();
  const me = useMe();
  const resumes = useResumes();
  const models = useModels();
  const [chars, setChars] = useState(0);
  const [chosen, setChosen] = useState('');
  const craft = useMutation({
    mutationFn: api.craftManaged,
    onSuccess: ({ wire_id }) => {
      cache.invalidateQueries({ queryKey: ['me'] });
      cache.invalidateQueries({ queryKey: ['wires'] });
      router.push(`/tracker/${wire_id}`);
    },
  });

  const loaded = useLoaded(!!me.data && !!resumes.data && !!models.data);
  const loadError = me.error || resumes.error || models.error;
  if (loadError) return <Alert>{describeError(loadError)}</Alert>;
  if (!loaded || !me.data || !resumes.data || !models.data) return <Loader action="launch" label="Getting ready to craft" />;

  const own = resumes.data.filter((r) => !r.is_template);
  const locked = !me.data.is_paid && me.data.credits_left === 0;
  const fields = craft.error instanceof ApiError ? craft.error.fields : {};
  const resume = own.find((r) => r.id === chosen) ?? own[0];

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    craft.mutate({
      resume_id: String(form.get('resume_id')),
      model_id: String(form.get('model_id')),
      job_description: String(form.get('job_description')),
      job_url: String(form.get('job_url') || '') || undefined,
    });
  }

  return (
    <>
      {craft.isPending && <Loader action="craft" size={140} label="Crafting your resume. This can take a minute." />}
      {/* hidden, not gone: a craft that fails comes back to what was typed */}
      <div className={cx('page contents', craft.isPending && 'hidden!')}>
        <PageHeader title="Craft a resume" description="Paste the job description" />
        <form onSubmit={submit} noValidate className="grid flex-1 gap-4 @3xl:grid-cols-[minmax(0,1fr)_380px]">
          <Card title="Job description" className="min-h-96">
            <Textarea
              name="job_description"
              aria-label="Job description"
              placeholder="Paste the whole posting here"
              maxLength={MAX_JOB_CHARS}
              className="min-h-64 flex-1 resize-none [field-sizing:fixed]"
              onChange={(e) => setChars(e.target.value.length)}
            />
            <p className={fields.job_description ? 'text-destructive mt-2 text-xs font-medium' : 'text-muted-foreground mt-2 text-xs'}>
              {fields.job_description ?? `${chars.toLocaleString()} of ${MAX_JOB_CHARS.toLocaleString()} characters`}
            </p>
          </Card>
          <Card title="Options">
            <div className="flex flex-1 flex-col gap-4">
              <Field label="Resume" error={fields.resume_id}>
                <Select name="resume_id" disabled={!own.length} onChange={(e) => setChosen(e.target.value)}>
                  {!own.length && <option>No resume yet</option>}
                  {own.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Model" error={fields.model_id}>
                <Select name="model_id">
                  {models.data.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.label} · {m.credit_multiplier} credit{m.credit_multiplier === 1 ? '' : 's'}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Job link (optional)" error={fields.job_url}>
                <Input name="job_url" type="url" placeholder="https://" />
              </Field>
              {resume && <ResumeSheet content={resume.content} />}
              {!resume && (
                <div className="flex flex-1 flex-col items-center justify-center gap-3 rounded-lg border border-dashed p-6 text-center">
                  <p className="text-muted-foreground">We work from the resume you already have.</p>
                  <ButtonLink href="/resumes">Add a resume</ButtonLink>
                </div>
              )}
              {locked && (
                <div className="bg-muted flex items-center justify-between gap-3 rounded-lg p-3">
                  <p>No credits left. The extension still works with your own key or a local model.</p>
                  <ButtonLink href="/plan" variant="outline">
                    See plans
                  </ButtonLink>
                </div>
              )}
              <Alert>{craft.error && !Object.keys(fields).length ? describeError(craft.error) : ''}</Alert>
              <Button type="submit" busy={craft.isPending} disabled={locked || !own.length} className="w-full">
                <Sparkles size={16} />
                Craft resume
              </Button>
              <p className="text-muted-foreground text-center text-xs">{me.data.credits_left} credits left</p>
            </div>
          </Card>
        </form>
      </div>
    </>
  );
}
