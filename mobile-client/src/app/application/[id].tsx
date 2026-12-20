import { useMutation, useQueryClient } from '@tanstack/react-query';
import * as Clipboard from 'expo-clipboard';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import { MODE_LABELS, STATUS_LABELS, STATUSES } from '@jumpjob/shared';
import { api, message } from '@/api';
import { sharePdf } from '@/api/files';
import { useSetStatus, useWire } from '@/api/queries';
import { haptic } from '@/haptics';
import { space } from '@/theme/tokens';
import { Button } from '@/ui/Button';
import { confirmDestructive } from '@/ui/confirm';
import { date } from '@/ui/format';
import { Row, Section } from '@/ui/List';
import { ResumeText, resumeToText } from '@/ui/ResumeText';
import { Screen } from '@/ui/Screen';
import { OptionSheet } from '@/ui/Sheet';
import { ErrorState, Notice, Skeleton } from '@/ui/States';
import { T } from '@/ui/Text';

export default function Application() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const cache = useQueryClient();
  const { data: wire, error, refetch } = useWire(id);
  const setStatus = useSetStatus();
  const [picking, setPicking] = useState(false);
  const [copied, setCopied] = useState(false);
  const share = useMutation({ mutationFn: () => sharePdf(api.wirePdf(id)), onError: () => haptic('failed') });
  const remove = useMutation({
    mutationFn: () => api.deleteWire(id),
    onSuccess: async () => {
      await cache.invalidateQueries({ queryKey: ['wires'] });
      router.back();
    },
  });

  const result = wire?.result;
  const keywords = result?.jd?.keywords ?? [];
  const gaps = result?.gaps ?? [];
  const check = result?.verification;
  const failure = share.error || remove.error || setStatus.error;

  return (
    <Screen
      title={wire ? wire.title || 'Crafted resume' : 'Result'}
      back
      footer={
        result && (
          <View style={styles.actions}>
            <Button
              variant="outline"
              icon="content_copy"
              label={copied ? 'Copied' : 'Copy text'}
              style={styles.half}
              onPress={async () => {
                await Clipboard.setStringAsync(resumeToText(result));
                setCopied(true);
              }}
            />
            <Button icon="share" label="Share PDF" style={styles.half} busy={share.isPending} onPress={() => share.mutate()} />
          </View>
        )
      }
    >
      <Notice tone="destructive" text={failure ? message(failure) : ''} />
      {error ? (
        <ErrorState error={error} retry={() => void refetch()} />
      ) : !wire || !result ? (
        <Skeleton rows={4} />
      ) : (
        <>
          <T variant="callout" tone="secondary">
            {[wire.company, date(wire.created_at), `${MODE_LABELS[wire.mode]}, ${wire.model}`].filter(Boolean).join(' · ')}
          </T>
          <Section>
            <Row title="Stage" value={STATUS_LABELS[wire.status]} onPress={() => setPicking(true)} />
            {wire.job_url && /^https?:\/\//.test(wire.job_url) ? <Row title="Open job posting" onPress={() => void Linking.openURL(wire.job_url!)} /> : null}
          </Section>
          {keywords.length > 0 && (
            <Section title={`Keywords: ${keywords.length - gaps.length} of ${keywords.length} in your resume`}>
              <Row title="Found" subtitle={keywords.filter((k) => !gaps.includes(k)).join(', ') || 'None'} />
              <Row title="Missing" subtitle={gaps.join(', ') || 'None'} />
            </Section>
          )}
          {check && (
            <Section title="Truth check">
              <Row title="Claims checked" value={String(check.checked)} />
              <Row title="Rejected and restored" value={String(check.rejected.length)} />
              <Row title="Flagged for you" value={String(check.flagged.length)} />
            </Section>
          )}
          <ResumeText content={result} />
          <Button
            variant="danger"
            label="Delete"
            busy={remove.isPending}
            onPress={() => confirmDestructive('Delete this application?', 'It will leave your tracker.', 'Delete', () => remove.mutate())}
          />
          <OptionSheet
            title="Stage"
            open={picking}
            onClose={() => setPicking(false)}
            value={wire.status}
            onPick={(status) => {
              if (status !== wire.status) setStatus.mutate({ id: wire.id, status });
            }}
            options={STATUSES.map((s) => ({ value: s, label: STATUS_LABELS[s] }))}
          />
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  actions: { flexDirection: 'row', gap: space.s },
  half: { flex: 1 },
});
