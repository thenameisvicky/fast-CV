import { useColorScheme } from 'react-native';
import { usePrefs } from '@/store/prefs';
import { colors } from './tokens';

export function useTheme() {
  const system = useColorScheme();
  const { theme } = usePrefs();
  const scheme = theme === 'system' ? (system === 'dark' ? 'dark' : 'light') : theme;
  return { scheme, colors: colors[scheme] };
}
