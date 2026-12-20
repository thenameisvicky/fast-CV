import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import type { Resume } from '@jumpjob/shared';
import { api, message } from '@/api';
import { importPdf } from '@/api/files';
import { useMe, useResumes } from '@/api/queries';
import { haptic } from '@/haptics';
import { usePrefs } from '@/store/prefs';
import { Button } from '@/ui/Button';
import { confirmDestructive } from '@/ui/confirm';
import { date } from '@/ui/format';
import { Row, Section } from '@/ui/List';
import { useLoaded } from '@/ui/Loader';
import { Screen } from '@/ui/Screen';
import { Empty, ErrorState, Notice } from '@/ui/States';
import { SwipeRow } from '@/ui/SwipeRow';

/** Mirrors the backend's limits; the server is what enforces them. */
const LIMIT = { free: 3, paid: 20 };

export default function Resumes() {
  const router = useRouter();
  const cache = useQueryClient();
  const resumes = useResumes();
  const me = useMe();
  const prefs = usePrefs();
  const refresh = () => cache.invalidateQueries({ queryKey: ['resumes'] });

  const upload = useMutation({
    mutationFn: importPdf,
    onSuccess: async (resume) => {
      if (!resume) return;
      haptic('uploaded');
      await refresh();
      router.push(`/resume/${resume.id}`);
    },
    onError: () => haptic('failed'),
  });
  const useTemplate = useMutation({
    mutationFn: (template: Resume) => api.createResume('My resume', template.content),
    onSuccess: refresh,
  });
  const remove = useMutation({ mutationFn: (id: string) => api.deleteResume(id), onSettled: refresh });

  const loaded = useLoaded(!!resumes.data);
  const own = resumes.data?.filter((r) => !r.is_template) ?? [];
  const templates = resumes.data?.filter((r) => r.is_template) ?? [];
  const limit = me.data?.is_paid ? LIMIT.paid : LIMIT.free;
  const full = own.length >= limit;
  const active = own.find((r) => r.id === prefs.resumeId) ?? own[0];
  const error = upload.error || useTemplate.error || remove.error;

  return (
    <Screen
      title="Resumes"
      subtitle={resumes.data && `${own.length} of ${limit} versions used${full ? '. Delete one to add another.' : ''}`}
      loading={
        upload.isPending
          ? { action: 'pack', label: 'Reading your PDF' }
          : !resumes.error && !loaded && { action: 'pack', label: 'Getting your resumes' }
      }
      inTabs
      refreshing={resumes.isRefetching}
      onRefresh={() => void resumes.refetch()}
      footer={
        resumes.data && !full ? (
          <Button label="Upload a PDF" icon="upload_file" onPress={() => upload.mutate()} />
        ) : undefined
      }
    >
      <Notice tone="destructive" text={error ? message(error) : ''} />
      {resumes.error ? (
        <ErrorState error={resumes.error} retry={() => void resumes.refetch()} />
      ) : !resumes.data ? null : (
        <>
          {own.length ? (
            <Section>
              {own.map((r) => (
                <SwipeRow
                  key={r.id}
                  swipeLeft={{
                    label: 'Delete',
                    icon: 'delete',
                    destructive: true,
                    run: () => confirmDestructive('Delete this resume?', r.name, 'Delete', () => remove.mutate(r.id)),
                  }}
                >
                  <Row
                    title={r.name}
                    subtitle={`Changed ${date(r.updated_at)}`}
                    value={r.id === active?.id ? 'In use' : undefined}
                    onPress={() => router.push(`/resume/${r.id}`)}
                  />
                </SwipeRow>
              ))}
            </Section>
          ) : (
            <Empty icon="description" title="No resumes yet" text="Upload your resume as a PDF, or start from a template." />
          )}
          {!full && templates.length > 0 && (
            <Section title="Templates">
              {templates.map((t) => (
                <Row key={t.id} title={t.name} onPress={() => useTemplate.mutate(t)} />
              ))}
            </Section>
          )}
        </>
      )}
    </Screen>
  );
}
