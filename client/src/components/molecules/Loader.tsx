'use client';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { drawLoader, type Loading } from '@jumpjob/logo';
import { cx } from '@/utils/format';

/** The logo doing what the page is waiting for. */
export function Loader({ action, label, full, size = 104 }: { action: Loading; label: string; /** the whole window */ full?: boolean; size?: number }) {
  const holder = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => holder.current!.replaceChildren(drawLoader(size, action)), [action, size]);
  return (
    <div role="status" className={cx('loader flex flex-1 flex-col items-center justify-center gap-14 overflow-hidden p-8', full ? 'min-h-dvh' : 'min-h-80')}>
      <span ref={holder} />
      <p className="font-medium">{label}</p>
    </div>
  );
}

/** Long enough to see what the loader is doing. A page already in the cache never shows one. */
export function useLoaded(ready: boolean, ms = 800) {
  const [done, setDone] = useState(ready);
  const since = useRef(0);
  useEffect(() => {
    since.current ||= Date.now();
    if (!ready || done) return;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timer = setTimeout(() => setDone(true), still ? 0 : since.current + ms - Date.now());
    return () => clearTimeout(timer);
  }, [ready, done, ms]);
  return ready && done;
}
