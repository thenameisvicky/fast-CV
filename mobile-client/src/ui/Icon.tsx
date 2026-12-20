import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import type { ColorValue } from 'react-native';
import { useTheme } from '@/theme/theme';

export type IconName = Extract<SymbolViewProps['name'], object>['android'] & string;

/** Material Symbols. Decorative: whatever holds it carries the spoken label. */
export function Icon({ name, size = 24, color }: { name: IconName; size?: number; color?: ColorValue }) {
  const { colors } = useTheme();
  return <SymbolView name={{ android: name }} size={size} tintColor={color ?? colors.text} />;
}
