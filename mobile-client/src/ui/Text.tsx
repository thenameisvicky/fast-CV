import { Text, type TextProps } from 'react-native';
import { useTheme } from '@/theme/theme';
import { MAX_FONT_SCALE, type, type TypeRole } from '@/theme/tokens';

export function T({
  variant = 'body',
  tone = 'text',
  style,
  ...props
}: TextProps & { variant?: TypeRole; tone?: 'text' | 'secondary' | 'destructive' | 'onPrimary' | 'primary' }) {
  const { colors } = useTheme();
  return (
    <Text
      maxFontSizeMultiplier={MAX_FONT_SCALE}
      {...props}
      style={[type[variant], { color: colors[tone] }, style]}
    />
  );
}
