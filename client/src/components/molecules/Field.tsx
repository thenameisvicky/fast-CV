import type { ReactNode } from 'react';

export function Field({
  label,
  hint,
  error,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <label className="block space-y-2">
      <span className="block font-medium">{label}</span>
      {children}
      {error ? (
        <span role="alert" className="text-destructive block text-xs font-medium">
          {error}
        </span>
      ) : (
        hint && <span className="text-muted-foreground block text-xs">{hint}</span>
      )}
    </label>
  );
}
