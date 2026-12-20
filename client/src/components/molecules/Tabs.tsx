'use client';
import { useLayoutEffect, useRef, useState } from 'react';
import { cx } from '@/utils/format';

export function Tabs<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: { id: T; label: string }[];
  onChange: (next: T) => void;
  label: string;
}) {
  const list = useRef<HTMLDivElement>(null);
  const [pill, setPill] = useState<{ left: number; width: number }>();
  useLayoutEffect(() => {
    // follows the list, whose size changes when the font arrives
    const follow = new ResizeObserver(() => {
      const tab = list.current!.querySelector<HTMLElement>('[aria-selected=true]')!;
      setPill({ left: tab.offsetLeft, width: tab.offsetWidth });
    });
    follow.observe(list.current!);
    return () => follow.disconnect();
  }, [value]);

  return (
    <div ref={list} role="tablist" aria-label={label} className="relative inline-flex w-fit gap-1 rounded-xl border-[1.5px] border-(--edge) bg-muted p-1">
      <span aria-hidden className="bg-primary absolute inset-y-1 rounded-lg transition-[left,width] duration-250 ease-(--ease)" style={pill} />
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          role="tab"
          aria-selected={value === o.id}
          onClick={() => onChange(o.id)}
          className={cx(
            'relative rounded-lg px-3 py-1 font-semibold transition-colors duration-250',
            value === o.id ? 'text-primary-foreground' : 'text-muted-foreground hover:text-foreground',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
