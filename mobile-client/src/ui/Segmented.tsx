import { Pressable, ScrollView, StyleSheet } from 'react-native';
import { haptic } from '@/haptics';
import { useTheme } from '@/theme/theme';
import { radius, space, TOUCH } from '@/theme/tokens';
import { T } from './Text';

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
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row} accessibilityRole="tablist">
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
            style={[styles.item, { borderColor: selected ? colors.primary : colors.border }, selected && { backgroundColor: colors.primary }]}
          >
            <T variant="label" tone={selected ? 'onPrimary' : 'secondary'}>
              {o.label}
            </T>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { gap: space.s },
  item: { minHeight: TOUCH, minWidth: TOUCH, justifyContent: 'center', alignItems: 'center', paddingHorizontal: space.l, borderWidth: 1, borderRadius: radius.l },
});
