import { ChevronRight, type LucideIcon } from 'lucide-react';
import { useLayoutEffect, useRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { drawLoader, drawLogo, type Loading, type Motion } from '@jumpjob/logo';

export const cx = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(' ');

export const control =
  'w-full rounded-lg border-[1.5px] border-foreground/25 bg-card px-3 h-10 placeholder:text-muted-foreground focus:border-foreground';

export function Logo({ size, motion = 'once' }: { size: number; motion?: Motion }) {
  const holder = useRef<HTMLSpanElement>(null);
  const play = (how: Motion) => holder.current!.replaceChildren(drawLogo(size, how));
  useLayoutEffect(() => play(motion), [size, motion]);
  return (
    <span ref={holder} onPointerEnter={() => motion === 'still' && play('once')} style={{ width: size, height: size }} />
  );
}

/** The dark board the big logo plays on, doing whatever is being waited for. */
export function Stage({ action = 'launch', size = 96, className, children }: { action?: Loading; size?: number; className?: string; children?: ReactNode }) {
  const holder = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => holder.current!.replaceChildren(drawLoader(size, action)), [size, action]);
  return (
    <div className={cx('stage jj-dark', className)}>
      <span key={action} ref={holder} className="fade" />
      {children}
    </div>
  );
}

export const Loader = ({ action, label }: { action: Loading; label: string }) => (
  <div role="status" className="stage jj-dark late h-60">
    <Stage action={action} className="size-full" />
    <p className="absolute inset-x-0 bottom-3 text-center font-medium">{label}</p>
  </div>
);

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
        'inline-flex items-center justify-center gap-2 px-3 font-semibold',
        'disabled:cursor-not-allowed disabled:opacity-50',
        variant === 'ghost' ? 'hover:bg-muted h-9 rounded-lg transition-colors' : 'box box-press h-11',
        variant === 'default' && 'bg-primary! text-primary-foreground',
        className,
      )}
    />
  );
}

export const Chip = ({ tone = 'plain', children }: { tone?: 'plain' | 'gold' | 'pine'; children: ReactNode }) => (
  <span
    className={cx(
      'shrink-0 rounded-md px-1.5 py-0.5 text-xs font-semibold',
      tone === 'plain' && 'bg-muted',
      tone === 'gold' && 'bg-gold text-foreground',
      tone === 'pine' && 'bg-primary text-primary-foreground',
    )}
  >
    {children}
  </span>
);

/** A boxed row: what it is, what is chosen, and a way in to change it. */
export function Row({
  icon: Icon,
  label,
  value,
  chip,
  onClick,
  disabled,
}: {
  icon: LucideIcon;
  label: string;
  value?: string;
  chip?: ReactNode;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="box box-press flex min-h-14 w-full items-center gap-3 px-3 py-2 text-left disabled:cursor-not-allowed disabled:opacity-60"
    >
      <Icon className="size-5 shrink-0" aria-hidden />
      <span className="min-w-0 flex-1">
        <span className={cx('block truncate', value ? 'text-muted-foreground text-xs' : 'font-semibold')}>{label}</span>
        {value && <span className="block truncate font-semibold">{value}</span>}
      </span>
      {chip}
      <ChevronRight className="text-muted-foreground size-4 shrink-0" aria-hidden />
    </button>
  );
}

/** One of several boxes, of which one is chosen. */
export function Choice({
  label,
  text,
  chip,
  checked,
  disabled,
  onClick,
}: {
  label: string;
  text?: string;
  chip?: ReactNode;
  checked: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={checked}
      disabled={disabled}
      onClick={onClick}
      className={cx(
        'flex w-full items-center gap-3 rounded-xl border-[1.5px] px-3 py-2.5 text-left transition-[border-color,box-shadow] duration-200 disabled:cursor-not-allowed disabled:opacity-50',
        checked ? 'box' : 'border-foreground/25 bg-card hover:border-foreground',
      )}
    >
      <span
        aria-hidden
        className={cx('grid size-4 shrink-0 place-items-center rounded-full border-[1.5px]', checked ? 'border-foreground' : 'border-foreground/40')}
      >
        {checked && <span className="pop bg-primary size-2 rounded-full" />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-semibold">{label}</span>
        {text && <span className="text-muted-foreground block text-xs">{text}</span>}
      </span>
      {chip}
    </button>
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

export function Alert({ children }: { children?: string | false }) {
  if (!children) return null;
  return (
    <p role="alert" className="rise text-destructive rounded-xl border-[1.5px] border-current px-3 py-2 font-medium">
      {children}
    </p>
  );
}
