import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Pressable, RefreshControl, StyleSheet, View } from 'react-native';
import Animated, { interpolate, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { haptic } from '@/haptics';
import { useTheme } from '@/theme/theme';
import { space, TOUCH } from '@/theme/tokens';
import { Icon } from './Icon';
import { T } from './Text';

/**
 * A page: a top bar, a large title that scrolls away (the bar then shows it small), the content,
 * and the main action held at the bottom within thumb's reach.
 */
export function Screen({
  title,
  back,
  action,
  footer,
  refreshing,
  onRefresh,
  inTabs,
  children,
}: {
  title: string;
  back?: boolean;
  action?: ReactNode;
  footer?: ReactNode;
  refreshing?: boolean;
  onRefresh?: () => void;
  /** the tab bar already covers the bottom inset */
  inTabs?: boolean;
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

  return (
    <KeyboardAvoidingView behavior="padding" style={[styles.page, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      <View style={styles.bar}>
        {back && (
          <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} style={styles.back}>
            <Icon name="arrow_back" />
          </Pressable>
        )}
        <Animated.View style={[styles.barTitle, small]} importantForAccessibility="no-hide-descendants">
          <T variant="title" numberOfLines={1}>
            {title}
          </T>
        </Animated.View>
        {action}
        <Animated.View style={[styles.hairline, { backgroundColor: colors.border }, line]} />
      </View>
      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.content, { paddingBottom: space.l + (footer ? 0 : bottom) }]}
        refreshControl={
          onRefresh && (
            <RefreshControl
              refreshing={!!refreshing}
              onRefresh={() => {
                haptic('refresh');
                onRefresh();
              }}
              colors={[colors.primary]}
              progressBackgroundColor={colors.surface}
            />
          )
        }
      >
        <T variant="largeTitle" accessibilityRole="header">
          {title}
        </T>
        {children}
      </Animated.ScrollView>
      {footer && <View style={[styles.footer, { borderColor: colors.border, paddingBottom: space.m + bottom }]}>{footer}</View>}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  bar: { minHeight: 56, flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.l, gap: space.s },
  back: { width: TOUCH, height: TOUCH, alignItems: 'center', justifyContent: 'center', marginLeft: -space.m },
  barTitle: { flex: 1 },
  hairline: { position: 'absolute', left: 0, right: 0, bottom: 0, height: StyleSheet.hairlineWidth },
  content: { paddingHorizontal: space.l, gap: space.l },
  footer: { borderTopWidth: StyleSheet.hairlineWidth, paddingHorizontal: space.l, paddingTop: space.m, gap: space.s },
});
