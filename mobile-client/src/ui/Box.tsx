import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useTheme } from '@/theme/theme';
import { EDGE, LINE, radius } from '@/theme/tokens';

/**
 * A box with a solid lower edge, as on the dashboard and in the extension. Given something to do, it
 * sinks onto that edge when pressed.
 */
export function Box({
  onPress,
  color,
  style,
  face,
  children,
  ...props
}: Omit<PressableProps, 'style' | 'children'> & {
  color?: string;
  style?: StyleProp<ViewStyle>;
  /** the box itself, above the edge */
  face?: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  const { colors } = useTheme();
  const down = useSharedValue(0);
  const sink = useAnimatedStyle(() => ({ transform: [{ translateY: down.value * EDGE }] }));
  const press = (to: number) => () => {
    down.value = withTiming(to, { duration: 80 });
  };
  const body = (
    <Animated.View style={[styles.face, { borderColor: colors.edge, backgroundColor: color ?? colors.surface }, face, sink]}>{children}</Animated.View>
  );
  const outer = [styles.edge, { backgroundColor: colors.edge }, style];
  if (!onPress) return <View style={outer}>{body}</View>;
  return (
    <Pressable accessibilityRole="button" {...props} onPress={onPress} onPressIn={press(1)} onPressOut={press(0)} style={outer}>
      {body}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  edge: { borderRadius: radius.m, paddingBottom: EDGE },
  face: { borderWidth: LINE, borderRadius: radius.m, overflow: 'hidden' },
});
