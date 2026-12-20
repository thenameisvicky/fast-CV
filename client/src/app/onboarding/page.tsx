'use client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Check } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { describeError, type Resume } from '@jumpjob/shared';
import { api } from '@/api';
import { useMe, useModels, useResumes, useSettings } from '@/api/queries';
import { Button, ButtonLink } from '@/components/atoms/Button';
import { Logo } from '@/components/atoms/Logo';
import { Alert } from '@/components/molecules/Alert';
import { Loader, useLoaded } from '@/components/molecules/Loader';
import { PdfDrop } from '@/components/molecules/PdfDrop';
import {
  choiceFrom,
  ProviderPicker,
  settingsBody,
  type Choice,
} from '@/components/molecules/ProviderPicker';
import { SplitScreen } from '@/components/molecules/SplitScreen';
import { cx } from '@/utils/format';

const STEPS = [
  { name: 'Your resume', title: 'Add your resume', text: 'Everything we craft comes from it.' },
  { name: 'Model', title: 'Choose your model', text: 'You can change this later in Settings.' },
  { name: 'Ready', title: 'You are set up', text: 'Open a job posting with the extension, or paste one here.' },
];

/** The steps down the side, the current one filling the other half with its buttons at the bottom. */
function Frame({ step, children, footer }: { step: number; children: ReactNode; footer: ReactNode }) {
  return (
    <SplitScreen
      aside={
        <>
          <Logo size={32} />
          <ol aria-label="Setup progress" className="flex gap-4 md:flex-col md:gap-8">
            {STEPS.map((s, i) => (
              <li
                key={s.name}
                aria-current={i === step ? 'step' : undefined}
                className={cx('flex items-center gap-3', i > step && 'opacity-50')}
              >
                <span
                  className={cx(
                    'grid size-8 shrink-0 place-items-center rounded-full border border-current font-semibold md:size-10',
                    i <= step && 'bg-brand-foreground text-brand',
                  )}
                >
                  {i < step ? <Check size={16} aria-hidden /> : i + 1}
                </span>
                <span className="hidden font-semibold sm:block md:text-2xl">{s.name}</span>
              </li>
            ))}
          </ol>
          <p className="opacity-70">You can change all of this later.</p>
        </>
      }
    >
      <div key={step} className="page flex flex-1 flex-col gap-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{STEPS[step]!.title}</h1>
          <p className="text-muted-foreground">{STEPS[step]!.text}</p>
        </div>
        {children}
        <footer className="flex justify-between gap-2 border-t pt-4">{footer}</footer>
      </div>
    </SplitScreen>
  );
}

function Wizard() {
  const router = useRouter();
  const cache = useQueryClient();
  const me = useMe().data;
  const models = useModels().data;
  const settings = useSettings().data;
  const resumes = useResumes().data;
  const [step, setStep] = useState(0);
  const [picked, setPicked] = useState<Choice>();

  const useTemplate = useMutation({
    mutationFn: (t: Resume) => api.createResume('My resume', t.content),
    onSuccess: async () => {
      await cache.invalidateQueries({ queryKey: ['resumes'] });
      setStep(1);
    },
  });
  const saveModel = useMutation({
    mutationFn: (choice: Choice) => api.saveSettings(settingsBody(choice, models!)),
    onSuccess: async () => {
      await cache.invalidateQueries({ queryKey: ['settings'] });
      setStep(2);
    },
  });

  if (!me || !models || !settings || !resumes) return <Loader full action="launch" label="Packing your case" />;
  const locked = !me.is_paid && me.credits_left === 0;
  const choice = picked ?? choiceFrom(settings, locked);
  const own = resumes.filter((r) => !r.is_template);

  if (step === 0) {
    return (
      <Frame
        step={0}
        footer={
          <>
            <span />
            <Button variant={own.length ? 'default' : 'outline'} onClick={() => setStep(1)}>
              {own.length ? 'Continue' : 'Skip for now'}
            </Button>
          </>
        }
      >
        {own[0] && <p className="rounded-lg border px-4 py-3 font-medium">{own[0].name} is saved.</p>}
        <PdfDrop onImported={() => setStep(1)} />
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-muted-foreground">No PDF? Start from a template:</span>
          {resumes
            .filter((r) => r.is_template)
            .map((t) => (
              <Button key={t.id} size="sm" variant="outline" busy={useTemplate.isPending} onClick={() => useTemplate.mutate(t)}>
                {t.name}
              </Button>
            ))}
        </div>
        <Alert>{useTemplate.error ? describeError(useTemplate.error) : ''}</Alert>
      </Frame>
    );
  }

  if (step === 1) {
    return (
      <Frame
        step={1}
        footer={
          <>
            <Button variant="outline" onClick={() => setStep(0)}>
              Back
            </Button>
            <Button busy={saveModel.isPending} onClick={() => saveModel.mutate(choice)}>
              Continue
            </Button>
          </>
        }
      >
        <ProviderPicker value={choice} onChange={setPicked} models={models} locked={locked} />
        <Alert>{saveModel.error ? describeError(saveModel.error) : ''}</Alert>
      </Frame>
    );
  }

  return (
    <Frame
      step={2}
      footer={
        <>
          <Button variant="outline" onClick={() => router.push('/dashboard')}>
            Go to the dashboard
          </Button>
          <ButtonLink href="/craft">Craft my first resume</ButtonLink>
        </>
      }
    >
      <dl className="flex flex-1 flex-col divide-y rounded-lg border">
        {[
          ['Resume', own[0]?.name ?? 'Not added yet'],
          ['Model', choice.provider],
          ['Credits', String(me.credits_left)],
        ].map(([label, value]) => (
          <div key={label} className="flex flex-1 items-center justify-between gap-3 px-5 text-lg">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="font-medium capitalize">{value}</dd>
          </div>
        ))}
      </dl>
    </Frame>
  );
}

export default function Onboarding() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    api.restore().then(
      (signedIn) => (signedIn ? setReady(true) : router.replace('/signin')),
      () => router.replace('/signin'),
    );
  }, [router]);

  return ready ? <Wizard /> : <Loader full action="launch" label="Packing your case" />;
}
