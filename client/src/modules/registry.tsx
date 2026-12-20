import {
  CreditCard,
  FileText,
  LayoutDashboard,
  Settings,
  SquareKanban,
  Sparkles,
  type LucideIcon,
} from 'lucide-react';

/** The sidebar, in order. */
export const navGroups: { title: string; items: { href: string; label: string; icon: LucideIcon }[] }[] = [
  {
    title: 'Work',
    items: [
      { href: '/dashboard', label: 'Overview', icon: LayoutDashboard },
      { href: '/craft', label: 'Craft', icon: Sparkles },
      { href: '/tracker', label: 'Job tracker', icon: SquareKanban },
      { href: '/resumes', label: 'Resumes', icon: FileText },
    ],
  },
  {
    title: 'Account',
    items: [
      { href: '/settings', label: 'Settings', icon: Settings },
      { href: '/plan', label: 'Plan and credits', icon: CreditCard },
    ],
  },
];
