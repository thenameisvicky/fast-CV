import { Alert } from 'react-native';
import { haptic } from '@/haptics';

/** The system's own dialog before anything is thrown away. */
export function confirmDestructive(title: string, message: string, label: string, run: () => void) {
  haptic('destructive');
  Alert.alert(title, message, [
    { text: 'Cancel', style: 'cancel' },
    { text: label, style: 'destructive', onPress: run },
  ]);
}
