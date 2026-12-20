import { Children, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTheme } from '@/theme/theme';
import { radius, space } from '@/theme/tokens';
import { Icon } from './Icon';
import { T } from './Text';

/** Rows that belong together, with hairlines between them. */
export function Section({ title, children }: { title?: string; children: ReactNode }) {
  const { colors } = useTheme();
  return (
    <View style={styles.section}>
      {title && (
        <T variant="label" tone="secondary" accessibilityRole="header">
          {title}
        </T>
      )}
      <View style={[styles.box, { borderColor: colors.border, backgroundColor: colors.surface }]}>
        {Children.toArray(children).map((child, i) => (
          <View key={i} style={i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.border }}>
            {child}
          </View>
        ))}
      </View>
    </View>
  );
}

export function Row({
  title,
  subtitle,
  value,
  right,
  onPress,
  tone,
}: {
  title: string;
  subtitle?: string;
  value?: string;
  right?: ReactNode;
  onPress?: () => void;
  tone?: 'destructive';
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      disabled={!onPress}
      onPress={onPress}
      android_ripple={{ color: colors.border }}
      style={[styles.row, { backgroundColor: colors.surface }]}
    >
      <View style={styles.text}>
        <T tone={tone}>{title}</T>
        {subtitle && (
          <T variant="callout" tone="secondary">
            {subtitle}
          </T>
        )}
      </View>
      {value !== undefined && (
        <T variant="callout" tone="secondary" style={styles.value}>
          {value}
        </T>
      )}
      {right}
      {onPress && !right && <Icon name="chevron_right" size={20} color={colors.secondary} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  section: { gap: space.s },
  box: { borderWidth: StyleSheet.hairlineWidth, borderRadius: radius.m, overflow: 'hidden' },
  row: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: space.m, paddingHorizontal: space.l, paddingVertical: space.s },
  text: { flex: 1 },
  value: { flexShrink: 1, textAlign: 'right' },
});
