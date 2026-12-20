import { useRef, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import ReanimatedSwipeable, { type SwipeableMethods } from 'react-native-gesture-handler/ReanimatedSwipeable';
import { useTheme } from '@/theme/theme';
import { space } from '@/theme/tokens';
import { Icon, type IconName } from './Icon';
import { T } from './Text';

interface Action {
  label: string;
  icon: IconName;
  run: () => void;
  destructive?: boolean;
}

/**
 * A row that does something when swiped right or left. Screen readers cannot swipe a row, so the
 * same actions are offered to them by name.
 */
export function SwipeRow({ swipeRight, swipeLeft, children }: { swipeRight?: Action; swipeLeft?: Action; children: ReactNode }) {
  const { colors } = useTheme();
  const swipe = useRef<SwipeableMethods>(null);
  const actions = [swipeRight, swipeLeft].filter((a): a is Action => !!a);

  const panel = (a: Action) => (
    <View style={[styles.panel, { backgroundColor: a.destructive ? colors.destructive : colors.primary }]}>
      <Icon name={a.icon} color={colors.onPrimary} />
      <T variant="caption" tone="onPrimary">
        {a.label}
      </T>
    </View>
  );

  return (
    <View
      testID="swipe-row"
      accessibilityActions={actions.map((a) => ({ name: a.label, label: a.label }))}
      onAccessibilityAction={(e) => actions.find((a) => a.label === e.nativeEvent.actionName)?.run()}
    >
      <ReanimatedSwipeable
        ref={swipe}
        overshootLeft={false}
        overshootRight={false}
        // dragging a row to the right uncovers the panel on its left, and the other way round
        renderLeftActions={swipeRight && (() => panel(swipeRight))}
        renderRightActions={swipeLeft && (() => panel(swipeLeft))}
        onSwipeableWillOpen={(direction) => (direction === 'right' ? swipeRight : swipeLeft)?.run()}
        onSwipeableOpen={() => swipe.current?.close()}
      >
        {children}
      </ReanimatedSwipeable>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { width: 96, alignItems: 'center', justifyContent: 'center', gap: space.xs },
});
