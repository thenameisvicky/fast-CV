import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { haptic } from '@/haptics';
import { useTheme } from '@/theme/theme';
import { LINE, MOTION_MS, radius, space } from '@/theme/tokens';
import { Icon, type IconName } from './Icon';
import { T } from './Text';

const PILL = 60;

/** The tabs. The green pill slides to the open one. */
export function TabBar({ state, descriptors, emitter, navigateToTab, icons }: BottomTabBarProps & { icons: Record<string, IconName> }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const item = width / state.routes.length;
  const left = item * state.index + (item - PILL) / 2;
  const slide = useAnimatedStyle(() => ({
    transform: [{ translateX: withTiming(left, { duration: MOTION_MS, easing: Easing.out(Easing.cubic) }) }],
  }));
  return (
    <View accessibilityRole="tablist" style={[styles.bar, { backgroundColor: colors.surface, borderColor: colors.edge, paddingBottom: insets.bottom + space.xs }]}>
      <Animated.View style={[styles.pill, { backgroundColor: colors.primary }, slide]} />
      {state.routes.map((route, i) => {
        const open = i === state.index;
        const title = descriptors[route.key]!.options.title!;
        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityLabel={title}
            accessibilityState={{ selected: open }}
            onPress={() => {
              const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
              if (open || event.defaultPrevented) return;
              haptic('tabChanged');
              navigateToTab(route.key);
            }}
            style={styles.item}
          >
            <View style={styles.icon}>
              <Icon name={icons[route.name]!} size={22} color={open ? colors.onPrimary : colors.secondary} />
            </View>
            <T variant="caption" tone={open ? 'text' : 'secondary'} maxFontSizeMultiplier={1.2} numberOfLines={1}>
              {title}
            </T>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', borderTopWidth: LINE, paddingTop: space.s },
  pill: { position: 'absolute', top: space.s, left: 0, width: PILL, height: 32, borderRadius: radius.m },
  item: { flex: 1, minHeight: 52, alignItems: 'center', gap: 2 },
  icon: { height: 32, justifyContent: 'center' },
});
