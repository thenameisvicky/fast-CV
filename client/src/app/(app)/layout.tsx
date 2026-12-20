import type { ReactNode } from 'react';
import { AppShell } from '@/components/common/AppShell';

export default function AppLayout({ children }: { children: ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
