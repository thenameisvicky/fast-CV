'use client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { describeError, planOf } from '@jumpjob/shared';
import { api, signOut } from '@/api';
import { useMe, useModels, useSettings } from '@/api/queries';
import { Button } from '@/components/atoms/Button';
import { Card } from '@/components/atoms/Card';
import { Alert } from '@/components/molecules/Alert';
import { Loader, useLoaded } from '@/components/molecules/Loader';
import { PageHeader } from '@/components/molecules/PageHeader';
import {
  choiceFrom,
  ProviderPicker,
  settingsBody,
  type Choice,
} from '@/components/molecules/ProviderPicker';
import { currentTheme, setTheme, type Theme } from '@/context/theme';
import { cx } from '@/utils/format';

function Appearance() {
  const [theme, set] = useState<Theme>('light');
  useEffect(() => set(currentTheme()), []);

  return (
    <div role="radiogroup" aria-label="Theme" className="grid min-h-40 flex-1 grid-cols-2 gap-3">
      {(['light', 'dark'] as const).map((t) => (
        <button
          key={t}
          type="button"
          role="radio"
          aria-checked={theme === t}
          onClick={() => {
            setTheme(t);
            set(t);
          }}
          className={cx(
            'flex flex-col gap-2 rounded-lg border p-3 font-medium capitalize',
            theme === t ? 'box' : 'transition-colors hover:bg-muted',
          )}
        >
          {/* a small picture of the app in that theme */}
          <span
            aria-hidden
            className={cx('flex w-full flex-1 gap-1 rounded-md border p-1.5', t === 'light' ? 'bg-[#fbf7ef]' : 'bg-[#131315]')}
          >
            <span className={cx('w-1/4 rounded-sm', t === 'light' ? 'bg-[#f1e8d7]' : 'bg-[#29282a]')} />
            <span className={cx('flex-1 rounded-sm', t === 'light' ? 'bg-[#e2d7c2]' : 'bg-[#363436]')} />
          </span>
          {t}
        </button>
      ))}
    </div>
  );
}

export default function Settings() {
  const cache = useQueryClient();
  const me = useMe();
  const models = useModels();
  const settings = useSettings();
  const [picked, setPicked] = useState<Choice>();
  const save = useMutation({
    mutationFn: (choice: Choice) => api.saveSettings(settingsBody(choice, models.data!)),
    onSuccess: () => cache.invalidateQueries({ queryKey: ['settings'] }),
  });

  const loaded = useLoaded(!!me.data && !!models.data && !!settings.data);
  const error = me.error || models.error || settings.error;
  if (error) return <Alert>{describeError(error)}</Alert>;
  if (!loaded || !me.data || !models.data || !settings.data) return <Loader action="key" label="Unlocking your settings" />;
  const locked = !me.data.is_paid && me.data.credits_left === 0;
  const choice = picked ?? choiceFrom(settings.data, locked);

  return (
    <>
      <PageHeader title="Settings" description="The extension follows your model choice too" />
      <div className="grid flex-1 gap-4 @4xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Card title="Model" description="Which model crafts your resumes">
          <ProviderPicker
            value={choice}
            onChange={(next) => {
              setPicked(next);
              save.reset();
            }}
            models={models.data}
            locked={locked}
          />
          <div className="space-y-3 pt-5">
            <Alert>{save.error ? describeError(save.error) : ''}</Alert>
            <Button className="w-full" busy={save.isPending} onClick={() => save.mutate(choice)}>
              {save.isSuccess ? 'Saved ✓' : 'Save settings'}
            </Button>
          </div>
        </Card>
        <div className="flex flex-col gap-4">
          <Card title="Appearance" description="Saved in this browser" className="flex-1">
            <Appearance />
          </Card>
          <Card title="Account" description="Who you are signed in as" className="flex-1">
            <dl className="flex flex-1 flex-col divide-y rounded-lg border">
              {[
                ['Name', me.data.full_name || '—'],
                ['Email', me.data.email],
                ['Plan', planOf(me.data.is_paid ? me.data.plan : 'free').name],
              ].map(([label, value]) => (
                <div key={label} className="flex min-h-12 flex-1 items-center justify-between gap-3 px-4">
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="truncate font-medium">{value}</dd>
                </div>
              ))}
            </dl>
            <Button variant="outline" className="mt-3 w-full" onClick={signOut}>
              Log out
            </Button>
          </Card>
        </div>
      </div>
    </>
  );
}
