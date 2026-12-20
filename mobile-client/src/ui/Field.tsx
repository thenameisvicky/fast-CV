import { useState, type Ref } from 'react';
import { Pressable, StyleSheet, TextInput, View, type TextInputInstance, type TextInputProps } from 'react-native';
import { useTheme } from '@/theme/theme';
import { LINE, MAX_FONT_SCALE, radius, space, TOUCH, type } from '@/theme/tokens';
import { Icon } from './Icon';
import { T } from './Text';

/** A labelled input with the server's complaint beside it. What is typed in secret can be looked at. */
export function Field({
  label,
  error,
  hint,
  style,
  multiline,
  secureTextEntry,
  ...props
}: TextInputProps & { label: string; error?: string; hint?: string; ref?: Ref<TextInputInstance> }) {
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);
  const [shown, setShown] = useState(false);
  return (
    <View style={styles.wrap}>
      <T variant="label">{label}</T>
      <View>
        <TextInput
          accessibilityLabel={label}
          maxFontSizeMultiplier={MAX_FONT_SCALE}
          placeholderTextColor={colors.secondary}
          cursorColor={colors.primary}
          multiline={multiline}
          secureTextEntry={secureTextEntry && !shown}
          {...props}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={[
            type.body,
            styles.input,
            { color: colors.text, borderColor: error ? colors.destructive : focused ? colors.edge : colors.border, backgroundColor: colors.surface },
            multiline && styles.multiline,
            secureTextEntry && styles.secret,
            style,
          ]}
        />
        {secureTextEntry && (
          <Pressable accessibilityRole="button" accessibilityLabel={shown ? 'Hide text' : 'Show text'} onPress={() => setShown(!shown)} style={styles.eye}>
            <Icon name={shown ? 'visibility_off' : 'visibility'} size={22} color={colors.secondary} />
          </Pressable>
        )}
      </View>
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
  input: { minHeight: TOUCH, borderWidth: LINE, borderRadius: radius.m, paddingHorizontal: space.m, paddingVertical: space.s },
  secret: { paddingRight: TOUCH },
  eye: { position: 'absolute', right: 0, top: 0, width: TOUCH, height: '100%', alignItems: 'center', justifyContent: 'center' },
  multiline: { minHeight: 180, maxHeight: 320, textAlignVertical: 'top' },
});
