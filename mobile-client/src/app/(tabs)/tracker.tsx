import { useRouter } from 'expo-router';
import { useState } from 'react';
import { STATUS_LABELS, STATUSES, type Status, type WireItem } from '@jumpjob/shared';
import { message } from '@/api';
import { useSetStatus, useWires } from '@/api/queries';
import { Button } from '@/ui/Button';
import { date, NEXT } from '@/ui/format';
import { Row, Section } from '@/ui/List';
import { Screen } from '@/ui/Screen';
import { Segmented } from '@/ui/Segmented';
import { OptionSheet } from '@/ui/Sheet';
import { Empty, ErrorState, Notice, Skeleton } from '@/ui/States';
import { SwipeRow } from '@/ui/SwipeRow';

export default function Tracker() {
  const router = useRouter();
  const wires = useWires();
  const setStatus = useSetStatus();
  const [stage, setStage] = useState<Status>('saved');
  const [moving, setMoving] = useState<WireItem>();
  const shown = wires.data?.filter((w) => w.status === stage) ?? [];
  const count = (s: Status) => wires.data?.filter((w) => w.status === s).length ?? 0;

  return (
    <Screen title="Tracker" inTabs refreshing={wires.isRefetching} onRefresh={() => void wires.refetch()}>
      <Segmented value={stage} onChange={setStage} options={STATUSES.map((s) => ({ value: s, label: `${STATUS_LABELS[s]} ${count(s)}` }))} />
      <Notice tone="destructive" text={setStatus.error ? message(setStatus.error) : ''} />
      {wires.error ? (
        <ErrorState error={wires.error} retry={() => void wires.refetch()} />
      ) : !wires.data ? (
        <Skeleton />
      ) : !shown.length ? (
        <Empty icon="inbox" title={`Nothing in ${STATUS_LABELS[stage]}`} text={wires.data.length ? 'Swipe a job to move it here.' : 'Every resume you craft shows up here.'}>
          {!wires.data.length && <Button label="Craft a resume" onPress={() => router.push('/')} />}
        </Empty>
      ) : (
        <Section>
          {shown.map((w) => {
            const next = NEXT[w.status];
            return (
              <SwipeRow
                key={w.id}
                swipeRight={next && { label: STATUS_LABELS[next], icon: 'arrow_forward', run: () => setStatus.mutate({ id: w.id, status: next }) }}
                swipeLeft={{ label: 'Move', icon: 'swap_horiz', run: () => setMoving(w) }}
              >
                <Row
                  title={w.title || 'Unknown role'}
                  subtitle={`${w.company || 'Unknown company'} · ${date(w.created_at)}`}
                  onPress={() => router.push(`/application/${w.id}`)}
                />
              </SwipeRow>
            );
          })}
        </Section>
      )}
      <OptionSheet
        title="Move to"
        open={!!moving}
        onClose={() => setMoving(undefined)}
        value={moving?.status}
        onPick={(status) => {
          if (moving && status !== moving.status) setStatus.mutate({ id: moving.id, status });
        }}
        options={STATUSES.map((s) => ({ value: s, label: STATUS_LABELS[s] }))}
      />
    </Screen>
  );
}
