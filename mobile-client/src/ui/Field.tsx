import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';
import { useTheme } from '@/theme/theme';
import { MAX_FONT_SCALE, radius, space, TOUCH, type } from '@/theme/tokens';
import { T } from './Text';

/** A labelled input with the server's complaint beside it. */
export function Field({
  label,
  error,
  hint,
  style,
  multiline,
  ...props
}: TextInputProps & { label: string; error?: string; hint?: string }) {
  const { colors } = useTheme();
  return (
    <View style={styles.wrap}>
      <T variant="label">{label}</T>
      <TextInput
        accessibilityLabel={label}
        maxFontSizeMultiplier={MAX_FONT_SCALE}
        placeholderTextColor={colors.secondary}
        cursorColor={colors.primary}
        multiline={multiline}
        {...props}
        style={[
          type.body,
          styles.input,
          { color: colors.text, borderColor: error ? colors.destructive : colors.border, backgroundColor: colors.surface },
          multiline && styles.multiline,
          style,
        ]}
      />
      {(error || hint) && (
        <T variant="footnote" tone={error ? 'destructive' : 'secondary'} accessibilityLiveRegion="polite">
          {error || hint}
        </T>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.xs },
  input: { minHeight: TOUCH, borderWidth: 1, borderRadius: radius.m, paddingHorizontal: space.m, paddingVertical: space.s },
  multiline: { minHeight: 180, maxHeight: 320, textAlignVertical: 'top' },
});
