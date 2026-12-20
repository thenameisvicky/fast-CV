import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Pressable, RefreshControl, StyleSheet, View, type RefreshControlProps } from 'react-native';
import Animated, { FadeIn, FadeInDown, interpolate, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { haptic } from '@/haptics';
import { useTheme } from '@/theme/theme';
import { LINE, MOTION_MS, space, TOUCH } from '@/theme/tokens';
import { Icon } from './Icon';
import { Loader } from './Loader';
import type { Loading } from './LogoMotion';
import { T } from './Text';

/** On Android the list is put inside its refresh control, so what comes in `props` has to go through. */
export function Refresh({ onRefresh, ...props }: RefreshControlProps & { onRefresh: () => void }) {
  const { colors } = useTheme();
  return (
    <RefreshControl
      {...props}
      onRefresh={() => {
        haptic('refresh');
        onRefresh();
      }}
      colors={[colors.primary]}
      progressBackgroundColor={colors.surface}
    />
  );
}

/**
 * A page: a large title that scrolls away, the content, and the main action held at the bottom
 * within thumb's reach. A page opened from another one has a bar with the way back, which shows the
 * title small once the large one is gone. While a page waits, the logo acts out what for.
 */
export function Screen({
  title,
  subtitle,
  back,
  action,
  footer,
  refreshing,
  onRefresh,
  inTabs,
  fixed,
  loading,
  children,
}: {
  title: string;
  subtitle?: string;
  back?: boolean;
  action?: ReactNode;
  footer?: ReactNode;
  refreshing?: boolean;
  onRefresh?: () => void;
  /** the tab bar already covers the bottom inset */
  inTabs?: boolean;
  /** the content fills the page and scrolls by itself */
  fixed?: boolean;
  loading?: { action: Loading; label: string } | false;
  children: ReactNode;
}) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const scrolled = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => {
    scrolled.value = e.contentOffset.y;
  });
  const small = useAnimatedStyle(() => ({ opacity: interpolate(scrolled.value, [24, 48], [0, 1], 'clamp') }));
  const line = useAnimatedStyle(() => ({ opacity: interpolate(scrolled.value, [0, 12], [0, 1], 'clamp') }));
  const bottom = inTabs ? 0 : insets.bottom;

  const heading = (
    <View style={styles.heading}>
      <View style={styles.page}>
        <T variant="largeTitle" accessibilityRole="header">
          {title}
        </T>
        {subtitle && (
          <T variant="callout" tone="secondary">
            {subtitle}
          </T>
        )}
      </View>
      {!back && action}
    </View>
  );

  return (
    <KeyboardAvoidingView behavior="padding" style={[styles.page, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      {back && (
        <View style={styles.bar}>
          <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} style={styles.back}>
            <Icon name="arrow_back" />
          </Pressable>
          <Animated.View style={[styles.barTitle, small]} importantForAccessibility="no-hide-descendants">
            <T variant="title" numberOfLines={1}>
              {title}
            </T>
          </Animated.View>
          {!loading && action}
          <Animated.View style={[styles.hairline, { backgroundColor: colors.border }, line]} />
        </View>
      )}
      {loading ? (
        <Loader {...loading} />
      ) : fixed ? (
        <Animated.View entering={FadeIn.duration(MOTION_MS)} style={styles.page}>
          <View style={styles.fixedHead}>{heading}</View>
          {children}
        </Animated.View>
      ) : (
        <Animated.ScrollView
          onScroll={onScroll}
          scrollEventThrottle={16}
          keyboardShouldPersistTaps="handled"
          refreshControl={onRefresh && <Refresh refreshing={!!refreshing} onRefresh={onRefresh} />}
        >
          <Animated.View entering={FadeInDown.duration(MOTION_MS)} style={[styles.content, !back && styles.top, { paddingBottom: space.xl + (footer ? 0 : bottom) }]}>
            {heading}
            {children}
          </Animated.View>
        </Animated.ScrollView>
      )}
      {footer && !loading && (
        <Animated.View entering={FadeIn.duration(MOTION_MS)} style={[styles.footer, { borderColor: colors.border, paddingBottom: space.m + bottom }]}>
          {footer}
        </Animated.View>
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  bar: { minHeight: 56, flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.l, gap: space.s },
  back: { width: TOUCH, height: TOUCH, alignItems: 'center', justifyContent: 'center', marginLeft: -space.m },
  barTitle: { flex: 1 },
  hairline: { position: 'absolute', left: 0, right: 0, bottom: 0, height: LINE },
  heading: { flexDirection: 'row', alignItems: 'center', gap: space.m },
  top: { paddingTop: space.l },
  content: { paddingHorizontal: space.l, gap: space.l },
  fixedHead: { paddingHorizontal: space.l, paddingTop: space.l, paddingBottom: space.m },
  footer: { borderTopWidth: LINE, paddingHorizontal: space.l, paddingTop: space.m, gap: space.s },
});
