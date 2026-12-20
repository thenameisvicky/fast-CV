import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { message } from '@/api';
import { useTheme } from '@/theme/theme';
import { LINE, MOTION_MS, radius, space } from '@/theme/tokens';
import { Button } from './Button';
import { Icon, type IconName } from './Icon';
import { T } from './Text';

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
export function Notice({ text, tone, children }: { text: ReactNode; tone?: 'destructive'; children?: ReactNode }) {
  const { colors } = useTheme();
  if (!text) return null;
  return (
    <Animated.View accessibilityRole="alert" entering={FadeInDown.duration(MOTION_MS)} style={[styles.notice, { borderColor: tone ? colors.destructive : colors.border, backgroundColor: colors.muted }]}>
      <T variant="callout" tone={tone ?? 'text'}>
        {text}
      </T>
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  empty: { alignItems: 'center', gap: space.s, padding: space.xl, borderWidth: LINE, borderStyle: 'dashed', borderRadius: radius.m },
  center: { textAlign: 'center' },
  notice: { gap: space.s, padding: space.m, borderRadius: radius.m, borderWidth: LINE },
});
