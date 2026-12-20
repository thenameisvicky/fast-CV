import type { ReactNode } from 'react';
import { cx } from '@/utils/format';

export function Card({
  title,
  description,
  action,
  flush,
  className,
  children,
}: {
  title?: string;
  description?: string;
  action?: ReactNode;
  /** no inner padding below the header, for tables and lists */
  flush?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      className={cx('bg-card flex min-w-0 flex-col rounded-xl border shadow-xs', className)}
    >
      {title && (
        <header className="flex items-start justify-between gap-3 p-5 pb-3">
          <div>
            <h2 className="font-semibold">{title}</h2>
            {description && <p className="text-muted-foreground">{description}</p>}
          </div>
          {action}
        </header>
      )}
      <div className={cx('flex min-h-0 flex-1 flex-col', !flush && 'p-5', !flush && title && 'pt-0')}>
        {children}
      </div>
    </section>
  );
}
