import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/theme/theme';
import { radius, space } from '@/theme/tokens';
import { Icon } from './Icon';
import { Row, Section } from './List';
import { T } from './Text';

/** A bottom sheet. Back and a tap on the dimmed page close it. */
export function Sheet({ title, open, onClose, children }: { title: string; open: boolean; onClose: () => void; children: ReactNode }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <KeyboardAvoidingView behavior="padding" style={styles.fill}>
        <Pressable accessibilityLabel="Close" style={[styles.fill, { backgroundColor: colors.scrim }]} onPress={onClose} />
        <View accessibilityViewIsModal style={[styles.sheet, { backgroundColor: colors.background, paddingBottom: space.l + insets.bottom }]}>
          <View style={[styles.handle, { backgroundColor: colors.border }]} />
          <T variant="title" accessibilityRole="header">
            {title}
          </T>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.body}>
            {children}
          </ScrollView>
        </View>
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
  fill: { flex: 1 },
  sheet: { maxHeight: '80%', borderTopLeftRadius: radius.l, borderTopRightRadius: radius.l, paddingHorizontal: space.l, paddingTop: space.s, gap: space.m },
  handle: { alignSelf: 'center', width: 32, height: 4, borderRadius: 2 },
  body: { gap: space.m },
  spacer: { width: 20 },
});
