import { useEffect, useRef, useState } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { FadeIn, FadeOut, useReducedMotion } from 'react-native-reanimated';
import { useTheme } from '@/theme/theme';
import { MOTION_MS, space } from '@/theme/tokens';
import { LogoMotion, type Loading } from './LogoMotion';
import { T } from './Text';

/** The logo doing what the page is waiting for. */
export function Loader({ action, label }: { action: Loading; label: string }) {
  return (
    <Animated.View entering={FadeIn.duration(MOTION_MS)} accessible accessibilityRole="progressbar" accessibilityLabel={label} style={styles.page}>
      <LogoMotion size={112} action={action} />
      <T variant="label" style={styles.label}>
        {label}
      </T>
    </Animated.View>
  );
}

/** What the app opens with: the logo arrives, then gives way to the first page. */
export function Launch() {
  const { colors } = useTheme();
  return (
    <Animated.View exiting={FadeOut.duration(MOTION_MS)} accessibilityLabel="JumpJob" style={[StyleSheet.absoluteFill, styles.page, { backgroundColor: colors.background }]}>
      <LogoMotion size={148} action="launch" />
      <Animated.View entering={FadeIn.delay(450).duration(300)}>
        <T variant="largeTitle">JumpJob</T>
      </Animated.View>
    </Animated.View>
  );
}

/** Long enough to see what the loader is doing. A page already in the cache never shows one. */
export function useLoaded(ready: boolean, ms = 800) {
  const [done, setDone] = useState(ready);
  const still = useReducedMotion();
  const since = useRef(0);
  useEffect(() => {
    since.current ||= Date.now();
    if (!ready || done) return;
    const timer = setTimeout(() => setDone(true), still ? 0 : since.current + ms - Date.now());
    return () => clearTimeout(timer);
  }, [ready, done, still, ms]);
  return ready && done;
}

const styles = StyleSheet.create({
  page: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: space.xxl, padding: space.xl, overflow: 'hidden' },
  label: { textAlign: 'center', marginTop: space.s },
});
