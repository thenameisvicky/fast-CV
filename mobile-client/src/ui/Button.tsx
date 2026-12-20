import { ActivityIndicator, Pressable, StyleSheet, View, type ViewStyle } from 'react-native';
import { useTheme } from '@/theme/theme';
import { radius, space, TOUCH } from '@/theme/tokens';
import { Icon, type IconName } from './Icon';
import { T } from './Text';

export function Button({
  label,
  onPress,
  variant = 'primary',
  icon,
  busy,
  disabled,
  style,
}: {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'outline' | 'danger' | 'plain';
  icon?: IconName;
  busy?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
}) {
  const { colors } = useTheme();
  const off = disabled || busy;
  const tone = variant === 'primary' ? 'onPrimary' : variant === 'danger' ? 'destructive' : 'text';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!off, busy: !!busy }}
      disabled={off}
      onPress={onPress}
      android_ripple={{ color: colors.border }}
      style={[
        styles.base,
        variant === 'primary' && { backgroundColor: colors.primary },
        (variant === 'outline' || variant === 'danger') && { borderWidth: 1, borderColor: colors.border },
        off && styles.off,
        style,
      ]}
    >
      <View style={styles.content}>
        {busy ? (
          <ActivityIndicator color={colors[tone]} />
        ) : (
          icon && <Icon name={icon} size={18} color={colors[tone]} />
        )}
        <T variant="label" tone={tone} numberOfLines={2} style={styles.label}>
          {label}
        </T>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { minHeight: TOUCH, borderRadius: radius.m, justifyContent: 'center', overflow: 'hidden' },
  content: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.s, paddingHorizontal: space.l, paddingVertical: space.s },
  label: { textAlign: 'center', flexShrink: 1 },
  off: { opacity: 0.5 },
});
