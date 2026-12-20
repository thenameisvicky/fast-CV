import * as Haptics from 'expo-haptics';
import { getPrefs } from '@/store/prefs';

/**
 * Every vibration in the app, by the moment that causes it. There is none for ordinary taps, and
 * none at all until the person switches haptics on under Account.
 * These use Android's own feedback, which stays silent when the phone's touch feedback is off.
 */
const EVENTS = {
  generated: Haptics.AndroidHaptics.Confirm,
  uploaded: Haptics.AndroidHaptics.Confirm,
  stageChanged: Haptics.AndroidHaptics.Context_Click,
  tabChanged: Haptics.AndroidHaptics.Segment_Tick,
  refresh: Haptics.AndroidHaptics.Gesture_End,
  blocked: Haptics.AndroidHaptics.Reject,
  destructive: Haptics.AndroidHaptics.Long_Press,
  failed: Haptics.AndroidHaptics.Reject,
} as const;

export type HapticEvent = keyof typeof EVENTS;

export function haptic(event: HapticEvent) {
  if (!getPrefs().vibrate) return;
  // older phones lack some effects; a missing buzz is not an error
  void Haptics.performAndroidHapticsAsync(EVENTS[event]).catch(() => {});
}
