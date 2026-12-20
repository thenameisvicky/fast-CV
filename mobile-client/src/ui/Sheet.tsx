import { useEffect, useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/theme/theme';
import { LINE, MOTION_MS, radius, space, TOUCH } from '@/theme/tokens';
import { Icon } from './Icon';
import { Row, Section } from './List';
import { T } from './Text';

/** A bottom sheet. It slides over the dimmed page; Back, the cross and a tap on the page close it. */
export function Sheet({ title, open, onClose, children }: { title: string; open: boolean; onClose: () => void; children: ReactNode }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  // stays up until it has slid away
  const [up, setUp] = useState(open);
  const shown = useSharedValue(0);
  useEffect(() => {
    shown.value = withTiming(open ? 1 : 0, { duration: MOTION_MS, easing: Easing.out(Easing.cubic) });
    if (open) return setUp(true);
    const timer = setTimeout(() => setUp(false), MOTION_MS);
    return () => clearTimeout(timer);
  }, [open, shown]);
  const dim = useAnimatedStyle(() => ({ opacity: shown.value }));
  const slide = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - shown.value) * height * 0.6 }] }));

  return (
    <Modal visible={open || up} transparent animationType="none" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <KeyboardAvoidingView behavior="padding" style={styles.page}>
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: colors.scrim }, dim]} />
        <Pressable accessibilityLabel="Close" style={styles.fill} onPress={onClose} />
        <Animated.View
          accessibilityViewIsModal
          style={[styles.sheet, { backgroundColor: colors.background, borderColor: colors.edge, paddingBottom: space.l + insets.bottom }, slide]}
        >
          <View style={styles.head}>
            <T variant="title" accessibilityRole="header" style={styles.fill}>
              {title}
            </T>
            <Pressable accessibilityRole="button" accessibilityLabel={`Close ${title}`} onPress={onClose} style={styles.close}>
              <Icon name="close" />
            </Pressable>
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.body}>
            {children}
          </ScrollView>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export function OptionSheet<V extends string>({
  title,
  open,
  onClose,
  options,
  value,
  onPick,
}: {
  title: string;
  open: boolean;
  onClose: () => void;
  options: { value: V; label: string; detail?: string }[];
  value?: V;
  onPick: (value: V) => void;
}) {
  return (
    <Sheet title={title} open={open} onClose={onClose}>
      <Section>
        {options.map((o) => (
          <Row
            key={o.value}
            title={o.label}
            subtitle={o.detail}
            right={o.value === value ? <Icon name="check" size={20} /> : <View style={styles.spacer} />}
            onPress={() => {
              onPick(o.value);
              onClose();
            }}
          />
        ))}
      </Section>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, justifyContent: 'flex-end' },
  fill: { flex: 1 },
  sheet: { maxHeight: '80%', borderWidth: LINE, borderBottomWidth: 0, borderTopLeftRadius: radius.l, borderTopRightRadius: radius.l, paddingHorizontal: space.l, paddingTop: space.s, gap: space.s },
  head: { flexDirection: 'row', alignItems: 'center' },
  close: { width: TOUCH, height: TOUCH, alignItems: 'center', justifyContent: 'center', marginRight: -space.m },
  body: { gap: space.m },
  spacer: { width: 20 },
});
