import { ActivityIndicator, Pressable, StyleSheet, View, type ViewStyle } from 'react-native';
import { useTheme } from '@/theme/theme';
import { space, TOUCH } from '@/theme/tokens';
import { Box } from './Box';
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
  const content = (
    <View style={styles.content}>
      {busy ? <ActivityIndicator color={colors[tone]} /> : icon && <Icon name={icon} size={18} color={colors[tone]} />}
      <T variant="label" tone={tone} numberOfLines={2} style={styles.label}>
        {label}
      </T>
    </View>
  );
  const props = {
    accessibilityRole: 'button',
    accessibilityLabel: label,
    accessibilityState: { disabled: !!off, busy: !!busy },
    disabled: off,
    onPress,
  } as const;
  if (variant === 'plain') {
    return (
      <Pressable {...props} style={({ pressed }) => [(off || pressed) && styles.off, style]}>
        {content}
      </Pressable>
    );
  }
  return (
    // faded as one picture, or the edge would show through the face
    <Box {...props} needsOffscreenAlphaCompositing color={variant === 'primary' ? colors.primary : undefined} style={[off && styles.off, style]}>
      {content}
    </Box>
  );
}

const styles = StyleSheet.create({
  content: { minHeight: TOUCH, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.s, paddingHorizontal: space.l, paddingVertical: space.s },
  label: { textAlign: 'center', flexShrink: 1 },
  off: { opacity: 0.5 },
});
