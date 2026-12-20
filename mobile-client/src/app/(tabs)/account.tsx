import { useState } from 'react';
import { Switch } from 'react-native';
import { useRouter } from 'expo-router';
import { api } from '@/api';
import { useBilling, useMe, useMode } from '@/api/queries';
import { clearKeys } from '@/store/keys';
import { setPrefs, usePrefs } from '@/store/prefs';
import { useTheme } from '@/theme/theme';
import { Button } from '@/ui/Button';
import { confirmDestructive } from '@/ui/confirm';
import { date } from '@/ui/format';
import { Row, Section } from '@/ui/List';
import { Screen } from '@/ui/Screen';
import { Segmented } from '@/ui/Segmented';
import { ErrorState, Skeleton } from '@/ui/States';

export default function Account() {
  const router = useRouter();
  const me = useMe();
  const billing = useBilling();
  const prefs = usePrefs();
  const { mode } = useMode();
  const { colors } = useTheme();
  const [leaving, setLeaving] = useState(false);

  const signOut = () =>
    confirmDestructive('Sign out?', 'Your own API keys are removed from this phone.', 'Sign out', async () => {
      setLeaving(true);
      await clearKeys();
      await api.logout();
    });

  return (
    <Screen
      title="Account"
      inTabs
      refreshing={billing.isRefetching}
      onRefresh={() => void Promise.all([me.refetch(), billing.refetch()])}
    >
      {billing.error || me.error ? (
        <ErrorState error={billing.error || me.error} retry={() => void Promise.all([me.refetch(), billing.refetch()])} />
      ) : !billing.data || !me.data ? (
        <Skeleton />
      ) : (
        <>
          <Section title="Plan">
            <Row title="Credits left" value={String(billing.data.credits_left)} />
            <Row title="Plan" value={billing.data.is_paid ? 'Managed' : 'Free'} />
            <Row title="Resets" value={billing.data.resets_on ? date(billing.data.resets_on) : '—'} />
            <Row title="Top up" value="Not open yet" />
          </Section>
          {billing.data.usage.length > 0 && (
            <Section title="Recent managed use">
              {billing.data.usage.slice(0, 5).map((u) => (
                <Row key={u.id} title={u.model} subtitle={date(u.created_at)} value={`${u.credits_spent} credits`} />
              ))}
            </Section>
          )}
          <Section title="Crafting">
            <Row title="Model and key" value={mode === 'byo' ? 'Own key' : 'Managed'} onPress={() => router.push('/model')} />
          </Section>
        </>
      )}

      <Section title="This phone">
        <Row
          title="Haptics"
          subtitle="Vibrate on results, uploads and moves"
          right={
            <Switch
              accessibilityLabel="Haptics"
              value={prefs.haptics}
              onValueChange={(haptics) => setPrefs({ haptics })}
              trackColor={{ true: colors.primary, false: colors.muted }}
              thumbColor={colors.surface}
            />
          }
        />
      </Section>
      <Segmented
        value={prefs.theme}
        onChange={(theme) => setPrefs({ theme })}
        options={[
          { value: 'system', label: 'System theme' },
          { value: 'light', label: 'Light' },
          { value: 'dark', label: 'Dark' },
        ]}
      />
      {me.data && (
        <Section title="Signed in as">
          <Row title={me.data.full_name || me.data.email} subtitle={me.data.full_name ? me.data.email : undefined} />
        </Section>
      )}
      <Button variant="danger" label="Sign out" busy={leaving} onPress={signOut} />
    </Screen>
  );
}
