import Link from 'next/link';
import type { ButtonHTMLAttributes, ComponentProps } from 'react';
import { cx } from '@/utils/format';

const VARIANTS = {
  default: 'box box-press bg-primary text-primary-foreground',
  outline: 'box box-press',
  ghost: 'rounded-lg transition-colors hover:bg-muted',
  destructive: 'box box-press text-destructive',
};
const SIZES = { sm: 'h-8 px-3', md: 'h-9 px-4', icon: 'size-9' };

export interface Look {
  variant?: keyof typeof VARIANTS;
  size?: keyof typeof SIZES;
}

export const buttonLook = ({ variant = 'default', size = 'md' }: Look, extra?: string) =>
  cx(
    'inline-flex shrink-0 items-center justify-center gap-2 font-semibold whitespace-nowrap',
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
      className={buttonLook({ variant, size }, className)}
    />
  );
}

export function ButtonLink({
  variant,
  size,
  className,
  ...props
}: Look & ComponentProps<typeof Link>) {
  return <Link {...props} className={buttonLook({ variant, size }, className)} />;
}
