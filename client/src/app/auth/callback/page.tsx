'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { describeError } from '@jumpjob/shared';
import { finishSocial } from '@/api/social';
import { ButtonLink } from '@/components/atoms/Button';
import { Alert } from '@/components/molecules/Alert';
import { Loader } from '@/components/molecules/Loader';

export default function Callback() {
  const router = useRouter();
  const started = useRef(false);
  const [error, setError] = useState('');

  useEffect(() => {
    // The code works only once, and React runs effects twice in development.
    if (started.current) return;
    started.current = true;
    finishSocial().then(
      (next) => router.replace(next),
      (e) => setError(describeError(e)),
    );
  }, [router]);

  return (
    <main className="grid min-h-dvh place-items-center p-4">
      {error ? (
        <div className="w-full max-w-sm space-y-3 text-center">
          <Alert>{error}</Alert>
          <ButtonLink href="/signin">Back to log in</ButtonLink>
        </div>
      ) : (
        <Loader action="key" label="Signing you in" />
      )}
    </main>
  );
}
