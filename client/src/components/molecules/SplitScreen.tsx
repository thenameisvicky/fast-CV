import type { ReactNode } from 'react';

/** Two full-height halves: a brand-coloured side panel and the form. On small screens the panel is a strip. */
export function SplitScreen({ aside, children }: { aside: ReactNode; children: ReactNode }) {
  return (
    <div className="bg-background grid min-h-dvh grid-rows-[auto_1fr] md:grid-cols-2 md:grid-rows-1">
      <aside className="on-brand bg-brand text-brand-foreground flex flex-col justify-between gap-8 p-6 md:p-12">
        {aside}
      </aside>
      <main className="flex min-w-0 flex-col p-6 md:p-12">{children}</main>
    </div>
  );
}
