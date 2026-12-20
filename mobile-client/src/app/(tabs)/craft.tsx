import { useMutation, useQueryClient } from '@tanstack/react-query';
import * as Clipboard from 'expo-clipboard';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet } from 'react-native';
import { MAX_JOB_CHARS, MIN_JOB_CHARS } from '@jumpjob/shared';
import { fieldErrors, isBlocked, message } from '@/api';
import { craft, type CraftInput } from '@/api/craft';
import { useMe, useMode, useModels, useResumes } from '@/api/queries';
import { haptic } from '@/haptics';
import { setDraft, useDraft } from '@/store/draft';
import { setPrefs, usePrefs } from '@/store/prefs';
import { Button } from '@/ui/Button';
import { Field } from '@/ui/Field';
import { Row, Section } from '@/ui/List';
import { useLoaded } from '@/ui/Loader';
import { Screen } from '@/ui/Screen';
import { Segmented } from '@/ui/Segmented';
import { OptionSheet } from '@/ui/Sheet';
import { Empty, ErrorState, Notice } from '@/ui/States';
import { T } from '@/ui/Text';

export default function Craft() {
  const router = useRouter();
  const cache = useQueryClient();
  const me = useMe();
  const resumes = useResumes();
  const models = useModels();
  const prefs = usePrefs();
  const { jobText, jobUrl } = useDraft();
  const [sheet, setSheet] = useState<'resume' | 'model'>();
  const [stage, setStage] = useState('');

  const run = useMutation({
    mutationFn: (input: CraftInput) => craft(input, setStage),
    onSuccess: async (id) => {
      haptic('generated');
      setDraft({ jobText: '', jobUrl: '' });
      await Promise.all(['me', 'wires', 'billing'].map((key) => cache.invalidateQueries({ queryKey: [key] })));
      router.push(`/application/${id}`);
    },
    onError: (e) => haptic(isBlocked(e) ? 'blocked' : 'failed'),
  });

  const loaded = useLoaded(!!me.data && !!resumes.data && !!models.data);
  const error = me.error || resumes.error || models.error;
  const own = resumes.data?.filter((r) => !r.is_template) ?? [];
  const resume = own.find((r) => r.id === prefs.resumeId) ?? own[0];
  const { mode, locked } = useMode();
  const vendor = prefs.vendor ?? 'gemini';
  const model = models.data?.find((m) => m.id === prefs.managedModelId) ?? models.data?.[0];
  const fields = fieldErrors(run.error);
  const length = jobText.trim().length;
  const ready = !!resume && length >= MIN_JOB_CHARS && !(mode === 'managed' && locked);

  return (
    <Screen
      title="Craft"
      subtitle="One job, one resume made for it"
      inTabs
      loading={
        run.isPending
          ? { action: stage.startsWith('Checking') ? 'print' : 'craft', label: stage || 'Starting' }
          : !error && !loaded && { action: 'launch', label: 'Getting ready to craft' }
      }
      refreshing={me.isRefetching}
      onRefresh={() => void Promise.all([me.refetch(), resumes.refetch(), models.refetch()])}
      action={
        me.data && <Button variant="outline" label={`${me.data.credits_left} credits`} onPress={() => router.push('/account')} />
      }
      footer={
        <>
          <Notice tone="destructive" text={run.error && !Object.keys(fields).length ? message(run.error) : ''}>
            {isBlocked(run.error) && <Button variant="outline" label="See plan and credits" onPress={() => router.push('/account')} />}
          </Notice>
          <Button
            label="Craft resume"
            icon="auto_awesome"
            disabled={!ready}
            onPress={() =>
              run.mutate({
                resumeId: resume!.id,
                jobText: jobText.trim(),
                jobUrl: jobUrl.trim(),
                mode,
                managedModelId: model?.id,
                vendor,
                modelName: prefs.modelNames[vendor],
              })
            }
          />
        </>
      }
    >
      {error ? (
        <ErrorState error={error} retry={() => void Promise.all([me.refetch(), resumes.refetch(), models.refetch()])} />
      ) : !me.data || !resumes.data || !models.data ? null : !resume ? (
        <Empty icon="description" title="No resume yet" text="We work from the resume you already have.">
          <Button label="Add a resume" onPress={() => router.push('/resumes')} />
        </Empty>
      ) : (
        <>
          <Field
            label="Job description"
            value={jobText}
            onChangeText={(text) => setDraft({ jobText: text })}
            multiline
            maxLength={MAX_JOB_CHARS}
            placeholder="Paste the whole posting, or share it from another app"
            error={fields.job_description}
            hint={length && length < MIN_JOB_CHARS ? `At least ${MIN_JOB_CHARS} characters` : undefined}
          />
          <Button variant="outline" label="Paste from clipboard" icon="content_paste" onPress={async () => setDraft({ jobText: (await Clipboard.getStringAsync()).slice(0, MAX_JOB_CHARS) })} />
          <Field
            label="Job link (optional)"
            value={jobUrl}
            onChangeText={(text) => setDraft({ jobUrl: text })}
            keyboardType="url"
            autoCapitalize="none"
            placeholder="https://"
            error={fields.job_url}
          />
          <Segmented
            value={mode}
            onChange={(next) => setPrefs({ mode: next })}
            options={[
              { value: 'managed', label: 'Managed' },
              { value: 'byo', label: 'Own key' },
            ]}
          />
          <Notice
            text={
              mode === 'managed' && locked ? (
                <>
                  No credits left. Use your own key, or{' '}
                  <T variant="callout" accessibilityRole="link" onPress={() => router.push('/plans')} style={styles.link}>
                    upgrade your plan
                  </T>
                  .
                </>
              ) : (
                ''
              )
            }
          />
          <Section>
            <Row title="Resume" value={resume.name} onPress={() => setSheet('resume')} />
            {mode === 'managed' ? (
              <Row title="Model" value={model?.label ?? 'None available'} onPress={() => setSheet('model')} />
            ) : (
              <Row title="Model and key" value={vendor} onPress={() => router.push('/model')} />
            )}
          </Section>
          <OptionSheet
            title="Resume"
            open={sheet === 'resume'}
            onClose={() => setSheet(undefined)}
            value={resume.id}
            onPick={(id) => setPrefs({ resumeId: id })}
            options={own.map((r) => ({ value: r.id, label: r.name }))}
          />
          <OptionSheet
            title="Model"
            open={sheet === 'model'}
            onClose={() => setSheet(undefined)}
            value={model?.id}
            onPick={(id) => setPrefs({ managedModelId: id })}
            options={models.data.map((m) => ({ value: m.id, label: m.label, detail: `${m.credit_multiplier} credit${m.credit_multiplier === 1 ? '' : 's'}` }))}
          />
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  link: { fontWeight: '600', textDecorationLine: 'underline' },
});
