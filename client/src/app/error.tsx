'use client';
import { Button } from '@/components/atoms/Button';

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="grid min-h-dvh place-items-center p-4 text-center">
      <div className="space-y-2">
        <h1 className="text-lg font-semibold">This page failed to load</h1>
        <Button onClick={reset}>Try again</Button>
      </div>
    </main>
  );
}
