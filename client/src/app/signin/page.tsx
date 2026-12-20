'use client';
import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import { ApiError, describeError, type Social } from '@jumpjob/shared';
import { afterSignIn, api } from '@/api';
import { startSocial } from '@/api/social';
import { Button } from '@/components/atoms/Button';
import { Input } from '@/components/atoms/Input';
import { Logo } from '@/components/atoms/Logo';
import { Alert } from '@/components/molecules/Alert';
import { Field } from '@/components/molecules/Field';
import { SplitScreen } from '@/components/molecules/SplitScreen';

export default function SignIn() {
  const router = useRouter();
  const [signup, setSignup] = useState(false);
  const submitForm = useMutation({
    mutationFn: async (form: FormData) => {
      const email = String(form.get('email'));
      const password = String(form.get('password'));
      await (signup ? api.signup(email, password) : api.login(email, password));
      return afterSignIn();
    },
    onSuccess: (next) => router.replace(next),
  });
  const social = useMutation({ mutationFn: (provider: Social) => startSocial(provider) });

  useEffect(() => {
    api.restore().then((signedIn) => signedIn && router.replace('/dashboard'), () => {});
  }, [router]);

  const error = submitForm.error || social.error;
  const fields = submitForm.error instanceof ApiError ? submitForm.error.fields : {};

  return (
    <SplitScreen
      aside={
        <>
          <Logo size={32} />
          <ul className="space-y-6 text-xl font-semibold md:text-3xl">
            <li>Your resume, matched to the job you are reading.</li>
            <li>Nothing added that you did not write.</li>
            <li>Every application tracked in one board.</li>
          </ul>
          <p className="opacity-70">Also in your browser, as the JumpJob extension.</p>
        </>
      }
    >
      <div className="m-auto w-full max-w-md space-y-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{signup ? 'Create an account' : 'Log in'}</h1>
          <p className="text-muted-foreground">
            {signup ? 'Use your email and a password.' : 'Enter your email and password.'}
          </p>
        </div>
        <form
          onSubmit={(e: FormEvent<HTMLFormElement>) => {
            e.preventDefault();
            social.reset();
            submitForm.mutate(new FormData(e.currentTarget));
          }}
          noValidate
          className="space-y-4"
        >
          <Alert>{error && !fields.email && !fields.password ? describeError(error) : ''}</Alert>
          <Field label="Email" error={fields.email}>
            <Input name="email" type="email" autoComplete="username" />
          </Field>
          <Field label="Password" error={fields.password} hint={signup ? 'At least 8 characters' : undefined}>
            <Input name="password" type="password" autoComplete={signup ? 'new-password' : 'current-password'} />
          </Field>
          <Button type="submit" busy={submitForm.isPending} className="w-full">
            {signup ? 'Create account' : 'Log in'}
          </Button>
        </form>
        <div className="grid grid-cols-2 gap-2">
          <Button variant="outline" onClick={() => social.mutate('google')}>
            Google
          </Button>
          <Button variant="outline" onClick={() => social.mutate('github')}>
            GitHub
          </Button>
        </div>
        <p className="text-muted-foreground text-center">
        {signup ? 'Already have an account?' : 'New here?'}{' '}
        <button
          type="button"
          className="text-foreground font-medium underline underline-offset-4"
          onClick={() => {
            setSignup(!signup);
            submitForm.reset();
            social.reset();
          }}
        >
          {signup ? 'Log in' : 'Create an account'}
        </button>
        </p>
      </div>
    </SplitScreen>
  );
}
