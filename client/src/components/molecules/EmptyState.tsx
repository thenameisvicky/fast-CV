import { Inbox, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

export interface Empty {
  icon?: LucideIcon;
  title: string;
  message: string;
  action?: ReactNode;
}

/** Fills whatever box it is in, with its message in the middle. */
export function EmptyState({ icon: Icon = Inbox, title, message, action }: Empty) {
  return (
    <div className="flex min-h-56 flex-1 flex-col items-center justify-center gap-1 p-6 text-center">
      <span className="bg-muted text-muted-foreground mb-2 grid size-11 place-items-center rounded-lg">
        <Icon size={20} aria-hidden />
      </span>
      <p className="font-semibold">{title}</p>
      <p className="text-muted-foreground max-w-sm">{message}</p>
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}
