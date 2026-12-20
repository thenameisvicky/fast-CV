'use client';
import { LogOut, Moon, PanelLeft, Sun } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { api, signOut } from '@/api';
import { useMe } from '@/api/queries';
import { Badge } from '@/components/atoms/Badge';
import { Button } from '@/components/atoms/Button';
import { Logo } from '@/components/atoms/Logo';
import { Loader, useLoaded } from '@/components/molecules/Loader';
import { currentTheme, setTheme } from '@/context/theme';
import { navGroups } from '@/modules/registry';
import { cx } from '@/utils/format';

function Sidebar({ open, mobile, close }: { open: boolean; mobile: boolean; close: () => void }) {
  const path = usePathname();
  const { data: me } = useMe();
  const wide = open || mobile;
  return (
    <aside
      className={cx(
        'bg-sidebar flex-col gap-4 p-3',
        mobile ? 'slide-in fixed inset-y-0 left-0 z-40 flex w-64 border-r' : 'hidden overflow-hidden transition-[width] duration-200 ease-(--ease) md:flex',
        !mobile && (open ? 'w-60' : 'w-16'),
      )}
    >
      <Link href="/dashboard" className="flex h-10 items-center px-2" onClick={close}>
        <Logo size={28} markOnly={!wide} />
      </Link>
      <nav aria-label="Main" className="flex-1 space-y-4 overflow-y-auto">
        {navGroups.map((group) => (
          <div key={group.title}>
            <p className={cx('text-muted-foreground px-2 pb-1 text-xs', !wide && 'sr-only')}>
              {group.title}
            </p>
            {group.items.map(({ href, label, icon: Icon }) => {
              const active = path.startsWith(href);
              return (
                <Link
                  key={href}
                  href={href}
                  title={label}
                  onClick={close}
                  aria-current={active ? 'page' : undefined}
                  className={cx(
                    'flex h-9 items-center gap-2 rounded-md px-3 transition-colors duration-200',
                    active ? 'bg-primary text-primary-foreground font-medium' : 'hover:bg-border/60',
                  )}
                >
                  <Icon size={16} className="shrink-0" aria-hidden />
                  <span className={cx('truncate', !wide && 'sr-only')}>{label}</span>
                </Link>
              );
            })}
          </div>
        ))}
      </nav>
      <div className="flex items-center gap-2 px-1">
        <span className="bg-brand text-brand-foreground grid size-8 shrink-0 place-items-center rounded-full text-xs font-semibold uppercase">
          {me?.email.slice(0, 2)}
        </span>
        {wide && (
          <>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium">{me?.full_name || me?.email}</span>
              <span className="text-muted-foreground block truncate text-xs">{me?.email}</span>
            </span>
            <Button variant="ghost" size="icon" aria-label="Log out" onClick={signOut}>
              <LogOut size={16} />
            </Button>
          </>
        )}
      </div>
    </aside>
  );
}

function Shell({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(true);
  const [mobile, setMobile] = useState(false);
  const [dark, setDark] = useState(false);
  const { data: me } = useMe();
  useEffect(() => setDark(currentTheme() === 'dark'), []);

  const toggle = () =>
    window.matchMedia('(min-width: 768px)').matches ? setOpen(!open) : setMobile(!mobile);

  return (
    <div className="bg-sidebar flex h-dvh overflow-hidden">
      <a href="#main" className="bg-card sr-only rounded-md border p-2 focus:not-sr-only focus:absolute focus:z-50">
        Skip to content
      </a>
      <Sidebar open={open} mobile={mobile} close={() => setMobile(false)} />
      {mobile && (
        <button aria-label="Close menu" className="fade fixed inset-0 z-30 bg-black/50" onClick={() => setMobile(false)} />
      )}
      {/* the inset content area */}
      <div className="bg-background flex min-w-0 flex-1 flex-col overflow-hidden md:my-2 md:mr-2 md:rounded-xl md:border md:shadow-xs">
        <header className="flex h-14 shrink-0 items-center gap-3 border-b px-4">
          <Button variant="outline" size="icon" aria-label="Toggle sidebar" onClick={toggle}>
            <PanelLeft size={16} />
          </Button>
          <span className="flex-1" />
          {me && (
            <Link href="/plan">
              <Badge tone="muted">{me.credits_left} credits</Badge>
            </Link>
          )}
          <Button
            variant="ghost"
            size="icon"
            aria-label={dark ? 'Use light theme' : 'Use dark theme'}
            onClick={() => {
              setTheme(dark ? 'light' : 'dark');
              setDark(!dark);
            }}
          >
            {dark ? <Sun size={16} /> : <Moon size={16} />}
          </Button>
        </header>
        <main id="main" className="@container flex min-h-0 flex-1 flex-col overflow-y-auto">
          <div className="page flex w-full flex-1 flex-col gap-4 p-4 md:p-6">{children}</div>
        </main>
      </div>
    </div>
  );
}

/** Pages inside render only for a signed-in visitor. */
export function AppShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    api.restore().then(
      (signedIn) => (signedIn ? setReady(true) : router.replace('/signin')),
      () => router.replace('/signin'),
    );
  }, [router]);

  // the logo plays to the end once, when the app opens
  return useLoaded(ready, 1500) ? <Shell>{children}</Shell> : <Loader full action="launch" label="JumpJob" size={132} />;
}
