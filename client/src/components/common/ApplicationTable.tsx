'use client';
import { useRouter } from 'next/navigation';
import { Sparkles } from 'lucide-react';
import { MODE_LABELS, STATUSES, type WireItem } from '@jumpjob/shared';
import { Badge } from '@/components/atoms/Badge';
import { ButtonLink } from '@/components/atoms/Button';
import { StatusSelect } from '@/components/molecules/StatusSelect';
import { fullDate } from '@/utils/format';
import { DataTable } from './DataTable';

export function ApplicationTable({
  wires,
  empty = 'Craft a resume here or from the extension.',
}: {
  wires: WireItem[];
  empty?: string;
}) {
  const router = useRouter();
  return (
    <DataTable
      rows={wires}
      onOpen={(w) => router.push(`/tracker/${w.id}`)}
      columns={[
        { header: 'Role', cell: (w) => w.title || 'Unknown role', sort: (w) => w.title ?? '' },
        { header: 'Company', cell: (w) => w.company || '—', sort: (w) => w.company ?? '' },
        { header: 'Date', cell: (w) => fullDate(w.created_at), sort: (w) => w.created_at },
        { header: 'Run with', cell: (w) => <Badge>{MODE_LABELS[w.mode]}</Badge> },
        {
          header: 'Status',
          cell: (w) => <StatusSelect id={w.id} status={w.status} label={w.title || 'this role'} />,
          sort: (w) => String(STATUSES.indexOf(w.status)),
        },
      ]}
      empty={{
        icon: Sparkles,
        title: 'Nothing here yet',
        message: empty,
        action: <ButtonLink href="/craft">Craft a resume</ButtonLink>,
      }}
      more={
        <>
          <p>Craft another resume here or from the extension.</p>
          <ButtonLink href="/craft" variant="outline">
            Craft a resume
          </ButtonLink>
        </>
      }
    />
  );
}
