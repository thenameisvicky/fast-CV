import { useEffect, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { message } from '@/api';
import { useTheme } from '@/theme/theme';
import { radius, space } from '@/theme/tokens';
import { Button } from './Button';
import { Icon, type IconName } from './Icon';
import { T } from './Text';

/** Grey rows while loading. Still when the phone asks for less motion. */
export function Skeleton({ rows = 3 }: { rows?: number }) {
  const { colors } = useTheme();
  const still = useReducedMotion();
  const fade = useSharedValue(1);
  useEffect(() => {
    if (!still) fade.value = withRepeat(withTiming(0.4, { duration: 700 }), -1, true);
  }, [fade, still]);
  const style = useAnimatedStyle(() => ({ opacity: fade.value }));
  return (
    <Animated.View style={[styles.gap, style]} accessibilityLabel="Loading">
      {Array.from({ length: rows }, (_, i) => (
        <View key={i} style={[styles.bone, { backgroundColor: colors.muted }]} />
      ))}
    </Animated.View>
  );
}

export function Empty({ icon, title, text, children }: { icon: IconName; title: string; text: string; children?: ReactNode }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.empty, { borderColor: colors.border }]}>
      <Icon name={icon} size={28} color={colors.secondary} />
      <T variant="headline">{title}</T>
      <T variant="callout" tone="secondary" style={styles.center}>
        {text}
      </T>
      {children}
    </View>
  );
}

export function ErrorState({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <Empty icon="error" title="Could not load this" text={message(error)}>
      <Button label="Try again" variant="outline" onPress={retry} />
    </Empty>
  );
}

/** Something to know about, with the next step when there is one. */
export function Notice({ text, tone, children }: { text: string; tone?: 'destructive'; children?: ReactNode }) {
  const { colors } = useTheme();
  if (!text) return null;
  return (
    <View accessibilityRole="alert" style={[styles.notice, { borderColor: tone ? colors.destructive : colors.border, backgroundColor: colors.muted }]}>
      <T variant="callout" tone={tone ?? 'text'}>
        {text}
      </T>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  gap: { gap: space.m },
  bone: { height: 64, borderRadius: radius.m },
  empty: { alignItems: 'center', gap: space.s, padding: space.xl, borderWidth: 1, borderStyle: 'dashed', borderRadius: radius.m },
  center: { textAlign: 'center' },
  notice: { gap: space.s, padding: space.m, borderRadius: radius.m, borderWidth: 1 },
});
