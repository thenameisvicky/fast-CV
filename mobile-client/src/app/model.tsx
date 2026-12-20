import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { DEFAULT_MODELS, type Vendor } from '@jumpjob/shared';
import { api, message } from '@/api';
import { useMode, useModels } from '@/api/queries';
import { getKey, setKey } from '@/store/keys';
import { setPrefs, usePrefs } from '@/store/prefs';
import { Button } from '@/ui/Button';
import { Field } from '@/ui/Field';
import { Icon } from '@/ui/Icon';
import { Row, Section } from '@/ui/List';
import { useLoaded } from '@/ui/Loader';
import { Screen } from '@/ui/Screen';
import { Segmented } from '@/ui/Segmented';
import { ErrorState, Notice } from '@/ui/States';

export default function ModelAndKey() {
  const cache = useQueryClient();
  const prefs = usePrefs();
  const models = useModels();
  const { mode } = useMode();
  const loaded = useLoaded(mode === 'byo' || !!models.data || !!models.error);
  const vendor = prefs.vendor ?? 'gemini';
  const [key, setTyped] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setTyped('');
    getKey(vendor).then((k) => setSaved(!!k), () => setSaved(false));
  }, [vendor]);

  // the choice is shared with the dashboard; the key never is
  const sync = useMutation({
    mutationFn: (choice: { default_provider: 'managed' | Vendor; default_model: string | null }) => api.saveSettings(choice),
    onSuccess: () => cache.invalidateQueries({ queryKey: ['settings'] }),
  });

  async function saveKey() {
    await setKey(vendor, key.trim());
    setSaved(!!key.trim());
    setTyped('');
    sync.mutate({ default_provider: vendor, default_model: prefs.modelNames[vendor]?.trim() || null });
  }

  return (
    <Screen title="Model and key" subtitle="What writes your resumes" back loading={!loaded && { action: 'key', label: 'Unlocking your settings' }}>
      <Segmented
        value={mode}
        onChange={(next) => setPrefs({ mode: next })}
        options={[
          { value: 'managed', label: 'Managed' },
          { value: 'byo', label: 'Own key' },
        ]}
      />
      <Notice tone="destructive" text={sync.error ? message(sync.error) : ''} />
      {mode === 'managed' ? (
        models.error ? (
          <ErrorState error={models.error} retry={() => void models.refetch()} />
        ) : !models.data ? null : (
          <Section title="We run the model and you spend credits">
            {models.data.map((m) => (
              <Row
                key={m.id}
                title={m.label}
                subtitle={`${m.credit_multiplier} credit${m.credit_multiplier === 1 ? '' : 's'}`}
                right={(prefs.managedModelId ?? models.data![0]?.id) === m.id ? <Icon name="check" size={20} /> : <View />}
                onPress={() => {
                  setPrefs({ managedModelId: m.id });
                  sync.mutate({ default_provider: 'managed', default_model: m.id });
                }}
              />
            ))}
          </Section>
        )
      ) : (
        <>
          <Segmented
            value={vendor}
            onChange={(next) => setPrefs({ vendor: next })}
            options={[
              { value: 'gemini', label: 'Gemini' },
              { value: 'openai', label: 'OpenAI' },
              { value: 'anthropic', label: 'Anthropic' },
            ]}
          />
          <Field
            label="API key"
            value={key}
            onChangeText={setTyped}
            secureTextEntry
            autoCapitalize="none"
            autoCorrect={false}
            placeholder={saved ? 'A key is saved on this phone' : 'Paste your key'}
            hint="Kept in this phone's secure store and sent only to the provider."
          />
          <Field
            label="Model name (optional)"
            value={prefs.modelNames[vendor] ?? ''}
            onChangeText={(name) => setPrefs({ modelNames: { ...prefs.modelNames, [vendor]: name } })}
            autoCapitalize="none"
            autoCorrect={false}
            placeholder={DEFAULT_MODELS[vendor]}
          />
          <Button label="Save key" disabled={!key.trim()} onPress={() => void saveKey()} />
          {saved && (
            <Button
              variant="danger"
              label="Remove key"
              onPress={async () => {
                await setKey(vendor, '');
                setSaved(false);
              }}
            />
          )}
        </>
      )}
    </Screen>
  );
}
