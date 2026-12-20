'use client';
import { useEffect, useState } from 'react';
import { ButtonLink } from '@/components/atoms/Button';
import { Loader } from '@/components/molecules/Loader';

/**
 * Google and GitHub only send people back to web addresses. This page is that address for the phone
 * app: it hands the one-time code on to the app, which holds the secret needed to use it.
 */
export default function MobileSignIn() {
  const [target, setTarget] = useState('');

  useEffect(() => {
    const app = `jumpjob://auth${window.location.search}`;
    setTarget(app);
    window.location.replace(app);
  }, []);

  return (
    <main className="grid min-h-dvh place-items-center p-6 text-center">
      <div className="space-y-4">
        <Loader action="launch" label="Returning to the JumpJob app" />
        {target && <ButtonLink href={target}>Open the app</ButtonLink>}
      </div>
    </main>
  );
}
