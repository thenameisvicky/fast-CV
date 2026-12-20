import { useMutation, useQuery } from '@tanstack/react-query';
import { browser } from '#imports';
import { useState, type FormEvent, type ReactNode } from 'react';
import { DEFAULT_LOCAL_URL, DEFAULT_MODELS, type Vendor } from '@jumpjob/shared';
import { call } from '@/lib/rpc';
import { store, type Launcher, type Prefs } from '@/lib/store';
import { Alert, Button, control, Field, Loader, Logo } from '@/ui/atoms';
import { mount } from '@/ui/mount';

const VENDORS: { id: Vendor; label: string }[] = [
  { id: 'gemini', label: 'Gemini' },
  { id: 'openai', label: 'OpenAI' },
  { id: 'anthropic', label: 'Anthropic' },
];

const Section = ({ title, text, children }: { title: string; text: string; children: ReactNode }) => (
  <section className="box space-y-3 p-5">
    <div>
      <h2 className="text-base font-semibold">{title}</h2>
      <p className="text-muted-foreground">{text}</p>
    </div>
    {children}
  </section>
);

function Models({ prefs }: { prefs: Prefs }) {
  const [saved, setSaved] = useState(false);
  const save = useMutation({
    mutationFn: async (form: FormData) => {
      const value = (name: string) => String(form.get(name) ?? '').trim();
      const localUrl = value('localUrl') || DEFAULT_LOCAL_URL;
      const { protocol, hostname } = new URL(localUrl);
      // a model on another machine needs the user's permission for that address
      if (!['localhost', '127.0.0.1'].includes(hostname)) {
        const granted = await browser.permissions.request({ origins: [`${protocol}//${hostname}/*`] });
        if (!granted) throw new Error('Permission for that address was not given.');
      }
      await store.setPrefs({
        keys: Object.fromEntries(VENDORS.map((v) => [v.id, value(`${v.id}-key`)])),
        models: Object.fromEntries(VENDORS.map((v) => [v.id, value(`${v.id}-model`)])),
        localUrl,
        localModel: value('localModel') || undefined,
      });
    },
    onSuccess: () => setSaved(true),
  });

  return (
    <form
      className="space-y-5"
      onInput={() => setSaved(false)}
      onSubmit={(e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        save.mutate(new FormData(e.currentTarget));
      }}
    >
      <Section title="Your API keys" text="Kept in this browser only. They are sent to the provider, never to JumpJob.">
        {VENDORS.map((v) => (
          <div key={v.id} className="grid gap-3 sm:grid-cols-2">
            <Field label={`${v.label} key`}>
              <input name={`${v.id}-key`} type="password" autoComplete="off" defaultValue={prefs.keys[v.id]} className={control} />
            </Field>
            <Field label={`${v.label} model`}>
              <input name={`${v.id}-model`} placeholder={DEFAULT_MODELS[v.id]} defaultValue={prefs.models[v.id]} className={control} />
            </Field>
          </div>
        ))}
      </Section>
      <Section title="Local model" text="Ollama. Start it with OLLAMA_ORIGINS set to this extension's address:">
        <code className="bg-muted block rounded-md p-2 break-all">{new URL(browser.runtime.getURL('/')).origin}</code>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Address">
            <input name="localUrl" type="url" defaultValue={prefs.localUrl} className={control} />
          </Field>
          <Field label="Model">
            <input name="localModel" placeholder={DEFAULT_MODELS.ollama} defaultValue={prefs.localModel} className={control} />
          </Field>
        </div>
      </Section>
      <Alert>{save.error?.message}</Alert>
      <Button type="submit">{saved ? 'Saved ✓' : 'Save'}</Button>
    </form>
  );
}

function Sites({ launcher, reload }: { launcher: Launcher; reload: () => void }) {
  const set = (patch: Partial<Launcher>) => store.setLauncher(patch).then(reload);
  const list = (items: string[], action: string, onClick: (item: string) => void, empty: string) =>
    items.length ? (
      <ul className="divide-y rounded-lg border">
        {items.map((item) => (
          <li key={item} className="flex items-center justify-between gap-2 p-2">
            <span className="truncate">{item}</span>
            <Button variant="outline" className="h-8!" onClick={() => onClick(item)}>
              {action}
            </Button>
          </li>
        ))}
      </ul>
    ) : (
      <p className="text-muted-foreground">{empty}</p>
    );

  return (
    <Section title="The button on pages" text="It appears on well-known job boards, and on sites you switch on from the toolbar popup.">
      <h3 className="font-medium">Hidden on</h3>
      {list(launcher.hiddenHosts, 'Show again', (h) => set({ hiddenHosts: launcher.hiddenHosts.filter((x) => x !== h) }), 'No site is hidden.')}
      <h3 className="font-medium">Switched on by you</h3>
      {list(
        launcher.sites,
        'Remove',
        (s) => {
          void browser.permissions.remove({ origins: [`${s}/*`] });
          void set({ sites: launcher.sites.filter((x) => x !== s) });
        },
        'No extra sites.',
      )}
    </Section>
  );
}

function Options() {
  const { data, refetch } = useQuery({
    queryKey: ['options'],
    queryFn: async () => ({ prefs: await store.prefs(), launcher: await store.launcher() }),
  });
  const logout = useMutation({ mutationFn: () => call('logout') });
  if (!data) {
    return (
      <main className="mx-auto max-w-2xl p-6">
        <Loader action="key" label="Unlocking your settings" />
      </main>
    );
  }
  return (
    <main className="rise mx-auto max-w-2xl space-y-5 p-6">
      <h1 className="flex items-center gap-3 text-2xl font-extrabold tracking-tight">
        <Logo size={40} /> Keys and settings
      </h1>
      <Models prefs={data.prefs} />
      <Sites launcher={data.launcher} reload={() => void refetch()} />
      <Button variant="outline" onClick={() => logout.mutate()}>
        {logout.isSuccess ? 'Signed out' : 'Sign out'}
      </Button>
    </main>
  );
}

mount(<Options />);
