import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  FadeInDown,
  FadeOut,
  LinearTransition,
  useAnimatedRef,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';
import { STATUS_LABELS, STATUSES, type Status, type WireItem } from '@jumpjob/shared';
import { message } from '@/api';
import { useSetStatus, useWires } from '@/api/queries';
import { haptic } from '@/haptics';
import { useDraft } from '@/store/draft';
import { useTheme } from '@/theme/theme';
import { LINE, MOTION_MS, radius, space, TOUCH } from '@/theme/tokens';
import { Box } from '@/ui/Box';
import { Button } from '@/ui/Button';
import { date, NEXT } from '@/ui/format';
import { Icon, type IconName } from '@/ui/Icon';
import { useLoaded } from '@/ui/Loader';
import { Refresh, Screen } from '@/ui/Screen';
import { OptionSheet } from '@/ui/Sheet';
import { Empty, ErrorState, Notice } from '@/ui/States';
import { T } from '@/ui/Text';

const EMPTY: Record<Status, { icon: IconName; text: string }> = {
  saved: { icon: 'bookmark', text: 'Every resume you craft starts here.' },
  applied: { icon: 'send', text: 'When you send an application, move it here.' },
  interview: { icon: 'forum', text: 'Jobs that called you back go here.' },
  offer: { icon: 'celebration', text: 'This one is worth waiting for.' },
  rejected: { icon: 'inbox', text: 'Nothing here, and that is fine.' },
};

/** One stage of the bar: how many, and which. All five fit the width of the phone. */
function Stage({ status, count, selected, onPress }: { status: Status; count: number; selected: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected }}
      accessibilityLabel={`${STATUS_LABELS[status]}, ${count}`}
      onPress={onPress}
      style={styles.stage}
    >
      <T variant="title" tone={selected ? 'text' : 'secondary'} maxFontSizeMultiplier={1.3} style={styles.number}>
        {count}
      </T>
      <T variant="caption" tone={selected ? 'text' : 'secondary'} maxFontSizeMultiplier={1.2} numberOfLines={1} adjustsFontSizeToFit>
        {STATUS_LABELS[status]}
      </T>
    </Pressable>
  );
}

/** The gold mark under the chosen stage. It follows the finger while the pages are swiped. */
function Mark({ x, width }: { x: SharedValue<number>; width: number }) {
  const { colors } = useTheme();
  const follow = useAnimatedStyle(() => ({ transform: [{ translateX: (x.value * (width - 2 * space.l)) / STATUSES.length / width }] }));
  return (
    <View style={styles.markRow}>
      <Animated.View style={[styles.mark, { width: `${100 / STATUSES.length}%`, backgroundColor: colors.accent, borderColor: colors.edge }, follow]} />
    </View>
  );
}

function JobCard({ wire, index, open, move, pick }: { wire: WireItem; index: number; open: () => void; move: (to: Status) => void; pick: () => void }) {
  const { colors } = useTheme();
  const next = NEXT[wire.status];
  const title = wire.title || 'Unknown role';
  const company = wire.company || 'Unknown company';
  return (
    <Animated.View
      entering={FadeInDown.delay(Math.min(index, 6) * 45).duration(MOTION_MS)}
      exiting={FadeOut.duration(MOTION_MS / 2)}
      layout={LinearTransition.duration(MOTION_MS)}
    >
      <Box onPress={open} accessibilityLabel={`${title}, ${company}`}>
        <View style={styles.job}>
          <View style={[styles.initial, { backgroundColor: colors.accent, borderColor: colors.edge }]}>
            <T variant="headline" style={styles.initialText} maxFontSizeMultiplier={1.2}>
              {company[0]!.toUpperCase()}
            </T>
          </View>
          <View style={styles.fill}>
            <T variant="headline" numberOfLines={2}>
              {title}
            </T>
            <T variant="callout" tone="secondary" numberOfLines={1}>
              {company} · {date(wire.created_at)}
            </T>
          </View>
        </View>
        <View style={[styles.moves, { borderColor: colors.border }]}>
          {next && (
            <Pressable accessibilityRole="button" accessibilityLabel={`Move to ${STATUS_LABELS[next]}`} onPress={() => move(next)} style={styles.next}>
              <T variant="label">
                Move to {STATUS_LABELS[next]}
              </T>
              <Icon name="arrow_forward" size={18} />
            </Pressable>
          )}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Change stage"
            onPress={pick}
            style={[styles.pick, next ? { borderLeftWidth: LINE, borderColor: colors.border } : styles.fill]}
          >
            {!next && <T variant="label">Change stage</T>}
            <Icon name="swap_horiz" size={20} />
          </Pressable>
        </View>
      </Box>
    </Animated.View>
  );
}

/**
 * The board, for a phone: one stage fills the screen, and a swipe or a tap on the bar goes to the
 * next. A card is moved with its own button, not dragged across columns.
 */
export default function Tracker() {
  const router = useRouter();
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const wires = useWires();
  const setStatus = useSetStatus();
  const draft = useDraft();
  const loaded = useLoaded(!!wires.data || !!wires.error);
  const [chosen, setStage] = useState<Status>();
  const [moving, setMoving] = useState<WireItem>();
  const pager = useAnimatedRef<Animated.ScrollView>();
  const x = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => {
    x.value = e.contentOffset.x;
  });

  const all = wires.data ?? [];
  const stage = chosen ?? 'saved';
  const of = (s: Status) => all.filter((w) => w.status === s);
  const active = of('applied').length + of('interview').length;
  const go = (s: Status) => {
    setStage(s);
    pager.current?.scrollTo({ x: STATUSES.indexOf(s) * width, animated: true });
  };

  return (
    <Screen
      title="Tracker"
      subtitle={all.length ? `${all.length} ${all.length === 1 ? 'job' : 'jobs'}, ${active} in progress` : undefined}
      inTabs
      fixed
      loading={!loaded && { action: 'stages', label: 'Lining up your applications' }}
    >
      {(!!setStatus.error || !!draft.jobText || !!draft.jobUrl) && (
        <View style={styles.notices}>
          <Notice tone="destructive" text={setStatus.error ? message(setStatus.error) : ''} />
          {(!!draft.jobText || !!draft.jobUrl) && (
            <Notice text="A job is waiting to be crafted.">
              <Button label="Continue" variant="outline" onPress={() => router.push('/craft')} />
            </Notice>
          )}
        </View>
      )}
      {wires.error ? (
        <View style={styles.only}>
          <ErrorState error={wires.error} retry={() => void wires.refetch()} />
        </View>
      ) : !all.length ? (
        <ScrollView contentContainerStyle={styles.only} refreshControl={<Refresh refreshing={wires.isRefetching} onRefresh={() => void wires.refetch()} />}>
          <Empty icon="work" title="No jobs yet" text="Craft a resume for a job and it is tracked here, from saved to offer.">
            <Button label="Craft a resume" icon="auto_awesome" onPress={() => router.push('/craft')} />
          </Empty>
        </ScrollView>
      ) : (
        <>
          <View accessibilityRole="tablist" style={styles.stages}>
            {STATUSES.map((s) => (
              <Stage key={s} status={s} count={of(s).length} selected={s === stage} onPress={() => go(s)} />
            ))}
          </View>
          <View style={[styles.under, { borderColor: colors.border }]}>
            <Mark x={x} width={width} />
          </View>
          <Animated.ScrollView
            ref={pager}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onScroll={onScroll}
            scrollEventThrottle={16}
            onMomentumScrollEnd={(e) => {
              const now = STATUSES[Math.round(e.nativeEvent.contentOffset.x / width)];
              if (!now || now === stage) return;
              haptic('tabChanged');
              setStage(now);
            }}
            style={styles.fill}
          >
            {STATUSES.map((s) => (
              <ScrollView
                key={s}
                // only the page in view is read out
                importantForAccessibility={s === stage ? 'auto' : 'no-hide-descendants'}
                style={{ width }}
                contentContainerStyle={styles.list}
                refreshControl={<Refresh refreshing={wires.isRefetching} onRefresh={() => void wires.refetch()} />}
              >
                {of(s).map((w, i) => (
                  <JobCard
                    key={w.id}
                    wire={w}
                    index={i}
                    open={() => router.push(`/application/${w.id}`)}
                    move={(status) => setStatus.mutate({ id: w.id, status })}
                    pick={() => setMoving(w)}
                  />
                ))}
                {!of(s).length && <Empty icon={EMPTY[s].icon} title={`Nothing in ${STATUS_LABELS[s]}`} text={EMPTY[s].text} />}
              </ScrollView>
            ))}
          </Animated.ScrollView>
        </>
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

const styles = StyleSheet.create({
  fill: { flex: 1 },
  notices: { paddingHorizontal: space.l, paddingBottom: space.m, gap: space.s },
  only: { flexGrow: 1, justifyContent: 'center', padding: space.l },
  stages: { flexDirection: 'row', paddingHorizontal: space.l },
  stage: { flex: 1, minHeight: 60, alignItems: 'center', justifyContent: 'center' },
  number: { fontVariant: ['tabular-nums'] },
  under: { borderBottomWidth: LINE },
  markRow: { marginHorizontal: space.l, marginBottom: -LINE },
  mark: { height: 6, borderWidth: LINE, borderTopLeftRadius: radius.s, borderTopRightRadius: radius.s },
  list: { flexGrow: 1, padding: space.l, gap: space.m },
  job: { flexDirection: 'row', alignItems: 'center', gap: space.m, padding: space.l },
  initial: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderWidth: LINE, borderRadius: radius.s },
  initialText: { color: '#1b1b1d' },
  moves: { flexDirection: 'row', borderTopWidth: LINE },
  next: { flex: 1, minHeight: TOUCH, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space.l },
  pick: { minWidth: 64, minHeight: TOUCH, flexDirection: 'row', gap: space.s, alignItems: 'center', justifyContent: 'center' },
});
