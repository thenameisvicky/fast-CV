import { useMutation } from '@tanstack/react-query';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { Keyboard, KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, useWindowDimensions, View, type TextInputInstance } from 'react-native';
import Animated, { FadeIn, LinearTransition } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ApiError, type Social } from '@jumpjob/shared';
import { api, fieldErrors, message } from '@/api';
import { socialSignIn } from '@/api/social';
import { haptic } from '@/haptics';
import { useTheme } from '@/theme/theme';
import { LINE, MOTION_MS, space } from '@/theme/tokens';
import { Button } from '@/ui/Button';
import { Field } from '@/ui/Field';
import { LogoMotion } from '@/ui/LogoMotion';
import { Segmented } from '@/ui/Segmented';
import { Notice } from '@/ui/States';
import { T } from '@/ui/Text';

function useKeyboardOpen() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const listeners = [Keyboard.addListener('keyboardDidShow', () => setOpen(true)), Keyboard.addListener('keyboardDidHide', () => setOpen(false))];
    return () => listeners.forEach((l) => l.remove());
  }, []);
  return open;
}

/** The logo on green, and the form on a sheet under it. While typing, the logo makes room for the form. */
export default function SignIn() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const short = useWindowDimensions().height < 700;
  const typing = useKeyboardOpen();
  const passwordField = useRef<TextInputInstance>(null);
  const [played, play] = useState(0);
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const signup = mode === 'signup';
  const submit = useMutation({
    mutationFn: () => (signup ? api.signup(email.trim(), password) : api.login(email.trim(), password)),
    onError: () => haptic('failed'),
  });
  const social = useMutation({ mutationFn: (provider: Social) => socialSignIn(provider), onError: () => haptic('failed') });
  const busy = submit.isPending || social.isPending;

  const fields = fieldErrors(submit.error);
  const error = submit.error || social.error;
  const refused = submit.error instanceof ApiError && submit.error.status === 401;
  const forget = () => {
    submit.reset();
    social.reset();
  };
  const send = () => {
    if (busy) return;
    social.reset();
    submit.mutate();
  };
  /** an answer to what was typed before no longer holds */
  const typed = (set: (text: string) => void) => (text: string) => {
    set(text);
    if (error) forget();
  };

  return (
    <KeyboardAvoidingView behavior="padding" style={[styles.page, { backgroundColor: colors.primary, paddingTop: insets.top }]}>
      <StatusBar style="light" />
      <View style={[styles.brand, short && styles.brandShort, typing && styles.brandSmall]}>
        <Pressable accessibilityLabel="JumpJob" onPress={() => play(played + 1)}>
          <LogoMotion key={played} size={typing ? 36 : short ? 72 : 120} action="launch" onGreen />
        </Pressable>
        <View style={!typing && styles.words}>
          <T variant={typing ? 'title' : 'largeTitle'} tone="onPrimary" accessibilityRole="header">
            JumpJob
          </T>
          {!typing && (
            <T variant={short ? 'callout' : 'body'} tone="onPrimary" style={styles.center}>
              A resume for every job, without inventing a word
            </T>
          )}
        </View>
      </View>

      <Animated.View
        entering={FadeIn.duration(MOTION_MS)}
        layout={LinearTransition.duration(MOTION_MS)}
        style={[styles.sheet, { backgroundColor: colors.background, borderColor: colors.edge }]}
      >
        <ScrollView style={styles.scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.form, { paddingBottom: space.xl + insets.bottom }]}>
          <Segmented
            value={mode}
            onChange={(next) => {
              setMode(next);
              forget();
            }}
            options={[
              { value: 'login', label: 'Log in' },
              { value: 'signup', label: 'Create account' },
            ]}
          />
          <Notice tone="destructive" text={error && !fields.email && !fields.password ? (refused ? 'Wrong email or password.' : message(error)) : ''} />
          <Field
            label="Email"
            placeholder="you@example.com"
            value={email}
            onChangeText={typed(setEmail)}
            error={fields.email}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => passwordField.current?.focus()}
          />
          <Field
            ref={passwordField}
            label="Password"
            placeholder={signup ? 'At least 8 characters' : 'Your password'}
            value={password}
            onChangeText={typed(setPassword)}
            error={fields.password}
            secureTextEntry
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete={signup ? 'new-password' : 'current-password'}
            returnKeyType="go"
            onSubmitEditing={send}
          />
          <Button label={signup ? 'Create account' : 'Log in'} busy={submit.isPending} disabled={social.isPending} onPress={send} />
          <View style={styles.or}>
            <View style={[styles.line, { backgroundColor: colors.border }]} />
            <T variant="footnote" tone="secondary">
              or continue with
            </T>
            <View style={[styles.line, { backgroundColor: colors.border }]} />
          </View>
          <View style={styles.social}>
            {(['google', 'github'] as const).map((provider) => (
              <Button
                key={provider}
                variant="outline"
                label={provider === 'google' ? 'Google' : 'GitHub'}
                style={styles.half}
                busy={social.isPending && social.variables === provider}
                disabled={busy}
                onPress={() => {
                  submit.reset();
                  social.mutate(provider);
                }}
              />
            ))}
          </View>
        </ScrollView>
      </Animated.View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  brand: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: space.l, padding: space.xl, overflow: 'hidden' },
  brandShort: { gap: space.s, padding: space.m },
  brandSmall: { flexGrow: 0, flexDirection: 'row', gap: space.m, padding: space.m },
  words: { alignItems: 'center', gap: space.xs },
  center: { textAlign: 'center' },
  sheet: { flexShrink: 1, borderTopWidth: LINE, borderTopLeftRadius: 28, borderTopRightRadius: 28, overflow: 'hidden' },
  scroll: { flexGrow: 0 },
  form: { paddingHorizontal: space.l, paddingTop: space.xl, gap: space.l },
  or: { flexDirection: 'row', alignItems: 'center', gap: space.m },
  line: { flex: 1, height: LINE },
  social: { flexDirection: 'row', gap: space.s },
  half: { flex: 1 },
});
