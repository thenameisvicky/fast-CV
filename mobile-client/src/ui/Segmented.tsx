import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, withTiming } from 'react-native-reanimated';
import { haptic } from '@/haptics';
import { useTheme } from '@/theme/theme';
import { LINE, MOTION_MS, radius, space, TOUCH } from '@/theme/tokens';
import { T } from './Text';

/** Two or three choices side by side; the filled part slides to the chosen one. */
export function Segmented<V extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: V; label: string }[];
  value: V;
  onChange: (value: V) => void;
}) {
  const { colors } = useTheme();
  const [width, setWidth] = useState(0);
  const item = (width - 2 * (space.xs + LINE)) / options.length;
  const left = item * options.findIndex((o) => o.value === value);
  const slide = useAnimatedStyle(() => ({
    transform: [{ translateX: withTiming(left, { duration: MOTION_MS, easing: Easing.out(Easing.cubic) }) }],
  }));
  return (
    <View
      accessibilityRole="tablist"
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={[styles.track, { borderColor: colors.edge, backgroundColor: colors.muted }]}
    >
      {width > 0 && <Animated.View style={[styles.pill, { width: item, backgroundColor: colors.primary }, slide]} />}
      {options.map((o) => {
        const selected = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => {
              if (selected) return;
              haptic('tabChanged');
              onChange(o.value);
            }}
            style={styles.item}
          >
            <T variant="label" numberOfLines={1} adjustsFontSizeToFit tone={selected ? 'onPrimary' : 'secondary'}>
              {o.label}
            </T>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: { flexDirection: 'row', padding: space.xs, borderWidth: LINE, borderRadius: radius.m },
  pill: { position: 'absolute', top: space.xs, bottom: space.xs, left: space.xs, borderRadius: radius.s },
  item: { flex: 1, minHeight: TOUCH - 2 * space.xs, justifyContent: 'center', alignItems: 'center', paddingHorizontal: space.xs },
});
