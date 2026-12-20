import { ButtonLink } from '@/components/atoms/Button';

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center p-4 text-center">
      <div className="space-y-2">
        <h1 className="text-6xl font-bold">404</h1>
        <p className="text-muted-foreground">There is no page at this address.</p>
        <ButtonLink href="/dashboard">Go to the dashboard</ButtonLink>
      </div>
    </main>
  );
}
