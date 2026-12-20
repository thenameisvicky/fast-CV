import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import type { Social } from '@jumpjob/shared';
import { api, fieldErrors, message } from '@/api';
import { socialSignIn } from '@/api/social';
import { haptic } from '@/haptics';
import { useTheme } from '@/theme/theme';
import { space } from '@/theme/tokens';
import { Button } from '@/ui/Button';
import { Field } from '@/ui/Field';
import { Screen } from '@/ui/Screen';
import { Notice } from '@/ui/States';

const LOGO = { light: require('../../assets/logo.png'), dark: require('../../assets/logo-dark.png') };

export default function SignIn() {
  const { scheme } = useTheme();
  const [signup, setSignup] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const submit = useMutation({
    mutationFn: () => (signup ? api.signup(email.trim(), password) : api.login(email.trim(), password)),
    onError: () => haptic('failed'),
  });
  const social = useMutation({ mutationFn: (provider: Social) => socialSignIn(provider), onError: () => haptic('failed') });

  const fields = fieldErrors(submit.error);
  const error = submit.error || social.error;

  return (
    <Screen
      title={signup ? 'Create account' : 'Log in'}
      footer={
        <>
          <Button label={signup ? 'Create account' : 'Log in'} busy={submit.isPending} onPress={() => submit.mutate()} />
          <Button
            variant="plain"
            label={signup ? 'I already have an account' : 'Create an account'}
            onPress={() => {
              setSignup(!signup);
              submit.reset();
              social.reset();
            }}
          />
        </>
      }
    >
      <Image source={LOGO[scheme]} style={styles.logo} accessibilityLabel="JumpJob" />
      <Notice tone="destructive" text={error && !fields.email && !fields.password ? message(error) : ''} />
      <Field
        label="Email"
        value={email}
        onChangeText={setEmail}
        error={fields.email}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
      />
      <Field
        label="Password"
        value={password}
        onChangeText={setPassword}
        error={fields.password}
        hint={signup ? 'At least 8 characters' : undefined}
        secureTextEntry
        autoCapitalize="none"
        autoComplete={signup ? 'new-password' : 'current-password'}
        onSubmitEditing={() => submit.mutate()}
      />
      <View style={styles.social}>
        <Button variant="outline" label="Google" style={styles.half} busy={social.isPending && social.variables === 'google'} onPress={() => social.mutate('google')} />
        <Button variant="outline" label="GitHub" style={styles.half} busy={social.isPending && social.variables === 'github'} onPress={() => social.mutate('github')} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  logo: { width: 52, height: 52, resizeMode: 'contain' },
  social: { flexDirection: 'row', gap: space.s },
  half: { flex: 1 },
});
