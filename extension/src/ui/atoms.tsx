import type { ButtonHTMLAttributes, ReactNode } from 'react';

export const cx = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(' ');

export const control = 'w-full rounded-md border bg-background px-3 h-9 placeholder:text-muted-foreground';

export function Button({
  variant = 'default',
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'default' | 'outline' | 'ghost' }) {
  return (
    <button
      type="button"
      {...props}
      className={cx(
        'inline-flex h-9 items-center justify-center gap-2 rounded-md px-3 font-medium',
        'disabled:cursor-not-allowed disabled:opacity-50',
        variant === 'default' && 'bg-primary text-primary-foreground',
        variant === 'outline' && 'border hover:bg-muted',
        variant === 'ghost' && 'hover:bg-muted',
        className,
      )}
    />
  );
}

export function Field({ label, error, children }: { label: string; error?: string; children: ReactNode }) {
  return (
    <label className="block space-y-1">
      <span className="block font-medium">{label}</span>
      {children}
      {error && (
        <span role="alert" className="text-destructive block text-xs font-medium">
          {error}
        </span>
      )}
    </label>
  );
}

export function Alert({ children }: { children?: string }) {
  if (!children) return null;
  return (
    <p role="alert" className="text-destructive rounded-md border border-current px-3 py-2 font-medium">
      {children}
    </p>
  );
}

export const Empty = ({ title, children }: { title: string; children?: ReactNode }) => (
  <div className="flex flex-1 flex-col items-center justify-center gap-2 rounded-lg border border-dashed p-6 text-center">
    <p className="font-semibold">{title}</p>
    <div className="text-muted-foreground">{children}</div>
  </div>
);
