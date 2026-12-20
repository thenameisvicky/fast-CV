import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { api, message } from '@/api';
import { sharePdf } from '@/api/files';
import { setPrefs, usePrefs } from '@/store/prefs';
import { Button } from '@/ui/Button';
import { confirmDestructive } from '@/ui/confirm';
import { ResumeText } from '@/ui/ResumeText';
import { useLoaded } from '@/ui/Loader';
import { Screen } from '@/ui/Screen';
import { ErrorState, Notice } from '@/ui/States';

export default function ResumeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const cache = useQueryClient();
  const prefs = usePrefs();
  const { data, error, refetch } = useQuery({ queryKey: ['resume', id], queryFn: () => api.resume(id) });
  const loaded = useLoaded(!!data);
  const share = useMutation({ mutationFn: () => sharePdf(api.pdf(data!.content)) });
  const remove = useMutation({
    mutationFn: () => api.deleteResume(id),
    onSuccess: async () => {
      await cache.invalidateQueries({ queryKey: ['resumes'] });
      router.back();
    },
  });
  const failure = share.error || remove.error;

  return (
    <Screen
      title={data?.name ?? 'Resume'}
      back
      loading={!error && !loaded && { action: 'print', label: 'Opening this resume' }}
      footer={
        data && (
          <>
            <Button
              label={prefs.resumeId === id ? 'Used for crafting' : 'Use for crafting'}
              disabled={prefs.resumeId === id}
              onPress={() => setPrefs({ resumeId: id })}
            />
            <Button variant="outline" icon="share" label="Share PDF" busy={share.isPending} onPress={() => share.mutate()} />
          </>
        )
      }
    >
      <Notice tone="destructive" text={failure ? message(failure) : ''} />
      {error ? (
        <ErrorState error={error} retry={() => void refetch()} />
      ) : !data ? null : (
        <>
          <ResumeText content={data.content} />
          <Button
            variant="danger"
            label="Delete"
            busy={remove.isPending}
            onPress={() => confirmDestructive('Delete this resume?', data.name, 'Delete', () => remove.mutate())}
          />
        </>
      )}
    </Screen>
  );
}
