import { useMutation } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import type { Social } from '@jumpjob/shared';
import { call, RpcError } from '@/lib/rpc';
import { Alert, Button, control, Field } from './atoms';
import { refresh } from './data';

export function SignIn() {
  const [signup, setSignup] = useState(false);
  const submit = useMutation({
    mutationFn: ({ email, password }: { email: string; password: string }) =>
      call(signup ? 'signup' : 'login', email, password),
    onSuccess: refresh,
  });
  const social = useMutation({ mutationFn: (p: Social) => call('social', p), onSuccess: refresh });
  const error = submit.error || social.error;
  const fields = submit.error instanceof RpcError ? submit.error.fields : {};

  return (
    <div className="space-y-3 p-4">
      <h1 className="text-base font-semibold">{signup ? 'Create an account' : 'Log in'}</h1>
      <form
        noValidate
        className="space-y-3"
        onSubmit={(e: FormEvent<HTMLFormElement>) => {
          e.preventDefault();
          const form = new FormData(e.currentTarget);
          social.reset();
          submit.mutate({ email: String(form.get('email')), password: String(form.get('password')) });
        }}
      >
        <Alert>{error && !fields.email && !fields.password ? error.message : ''}</Alert>
        <Field label="Email" error={fields.email}>
          <input name="email" type="email" autoComplete="username" className={control} />
        </Field>
        <Field label="Password" error={fields.password}>
          <input name="password" type="password" autoComplete={signup ? 'new-password' : 'current-password'} className={control} />
        </Field>
        <Button type="submit" className="w-full" disabled={submit.isPending}>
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
      <button type="button" className="underline underline-offset-4" onClick={() => setSignup(!signup)}>
        {signup ? 'I already have an account' : 'Create an account'}
      </button>
    </div>
  );
}
