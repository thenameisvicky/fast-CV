import { useState } from 'react';
import { StyleSheet, Switch, View } from 'react-native';
import { useRouter } from 'expo-router';
import { planOf } from '@jumpjob/shared';
import { api } from '@/api';
import { useBilling, useMe, useMode } from '@/api/queries';
import { haptic } from '@/haptics';
import { clearKeys } from '@/store/keys';
import { setPrefs, usePrefs } from '@/store/prefs';
import { useTheme } from '@/theme/theme';
import { space } from '@/theme/tokens';
import { Box } from '@/ui/Box';
import { Button } from '@/ui/Button';
import { confirmDestructive } from '@/ui/confirm';
import { date } from '@/ui/format';
import { Row, Section } from '@/ui/List';
import { useLoaded } from '@/ui/Loader';
import { Screen } from '@/ui/Screen';
import { Segmented } from '@/ui/Segmented';
import { ErrorState } from '@/ui/States';
import { T } from '@/ui/Text';

export default function Account() {
  const router = useRouter();
  const me = useMe();
  const billing = useBilling();
  const prefs = usePrefs();
  const { mode } = useMode();
  const { colors } = useTheme();
  const [leaving, setLeaving] = useState(false);

  const failed = billing.error || me.error;
  const loaded = useLoaded(!!billing.data && !!me.data);

  const signOut = () =>
    confirmDestructive('Sign out?', 'Your own API keys are removed from this phone.', 'Sign out', async () => {
      setLeaving(true);
      await clearKeys();
      await api.logout();
    });

  return (
    <Screen
      title="Account"
      subtitle={me.data?.email}
      inTabs
      loading={!failed && !loaded && { action: 'coins', label: 'Counting your credits' }}
      refreshing={billing.isRefetching}
      onRefresh={() => void Promise.all([me.refetch(), billing.refetch()])}
    >
      {failed ? (
        <ErrorState error={failed} retry={() => void Promise.all([me.refetch(), billing.refetch()])} />
      ) : !billing.data || !me.data ? null : (
        <>
          <Box color={colors.primary}>
            <View style={styles.credits}>
              <T tone="onPrimary" maxFontSizeMultiplier={1.3} style={styles.number}>
                {billing.data.credits_left}
              </T>
              <View style={styles.fill}>
                <T variant="headline" tone="onPrimary">
                  credits left
                </T>
                <T variant="callout" tone="onPrimary">
                  {planOf(billing.data.is_paid ? billing.data.plan : 'free').name} plan
                  {billing.data.resets_on ? `, resets ${date(billing.data.resets_on)}` : ''}
                </T>
              </View>
            </View>
          </Box>
          {billing.data.usage.length > 0 && (
            <Section title="Recent managed use">
              {billing.data.usage.slice(0, 5).map((u) => (
                <Row key={u.id} title={u.model} subtitle={date(u.created_at)} value={`${u.credits_spent} credit${u.credits_spent === 1 ? '' : 's'}`} />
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
              value={prefs.vibrate}
              onValueChange={(vibrate) => {
                setPrefs({ vibrate });
                // felt once on switching on; silent on switching off
                haptic('uploaded');
              }}
              trackColor={{ true: colors.primary, false: colors.muted }}
              thumbColor={colors.surface}
            />
          }
        />
      </Section>
      <T variant="label" tone="secondary" accessibilityRole="header" style={styles.theme}>
        Theme
      </T>
      <Segmented
        value={prefs.theme}
        onChange={(theme) => setPrefs({ theme })}
        options={[
          { value: 'system', label: 'System' },
          { value: 'light', label: 'Light' },
          { value: 'dark', label: 'Dark' },
        ]}
      />
      <Button variant="danger" label="Sign out" busy={leaving} onPress={signOut} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  credits: { flexDirection: 'row', alignItems: 'center', gap: space.l, padding: space.l },
  number: { fontSize: 48, lineHeight: 56, fontWeight: '700', fontVariant: ['tabular-nums'] },
  theme: { marginBottom: -space.s },
});
