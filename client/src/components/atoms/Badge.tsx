import type { ReactNode } from 'react';
import { cx } from '@/utils/format';

const TONES = {
  outline: 'border',
  solid: 'border border-primary bg-primary text-primary-foreground',
  muted: 'border border-transparent bg-muted',
  dashed: 'border border-dashed text-muted-foreground',
};

export function Badge({
  tone = 'outline',
  children,
}: {
  tone?: keyof typeof TONES;
  children: ReactNode;
}) {
  return (
    <span
      className={cx(
        'inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium',
        TONES[tone],
      )}
    >
      {children}
    </span>
  );
}
