import Link from 'next/link';
import type { ButtonHTMLAttributes, ComponentProps } from 'react';
import { cx } from '@/utils/format';

const VARIANTS = {
  default: 'bg-primary text-primary-foreground hover:opacity-90',
  outline: 'border bg-background hover:bg-muted',
  ghost: 'hover:bg-muted',
  destructive: 'border bg-background text-destructive hover:bg-muted',
};
const SIZES = { sm: 'h-8 px-3', md: 'h-9 px-4', icon: 'size-9' };

export interface Look {
  variant?: keyof typeof VARIANTS;
  size?: keyof typeof SIZES;
}

const look = ({ variant = 'default', size = 'md' }: Look, extra?: string) =>
  cx(
    'inline-flex shrink-0 items-center justify-center gap-2 rounded-md font-medium whitespace-nowrap',
    'disabled:cursor-not-allowed disabled:opacity-50',
    VARIANTS[variant],
    SIZES[size],
    extra,
  );

export function Button({
  variant,
  size,
  busy,
  className,
  ...props
}: Look & ButtonHTMLAttributes<HTMLButtonElement> & { busy?: boolean }) {
  return (
    <button
      type="button"
      {...props}
      disabled={busy || props.disabled}
      className={look({ variant, size }, className)}
    />
  );
}

export function ButtonLink({
  variant,
  size,
  className,
  ...props
}: Look & ComponentProps<typeof Link>) {
  return <Link {...props} className={look({ variant, size }, className)} />;
}
