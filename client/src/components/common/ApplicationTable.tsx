'use client';
import { Sparkles } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import { MODE_LABELS, STATUSES, type WireItem } from '@jumpjob/shared';
import { Badge } from '@/components/atoms/Badge';
import { Button, ButtonLink } from '@/components/atoms/Button';
import { Select } from '@/components/atoms/Input';
import { EmptyState } from '@/components/molecules/EmptyState';
import { StatusSelect } from '@/components/molecules/StatusSelect';
import { cx, fullDate } from '@/utils/format';

/** A column can be sorted when it says what to sort by. */
const COLUMNS: { header: string; cell: (w: WireItem) => ReactNode; sort?: (w: WireItem) => string }[] = [
  { header: 'Role', cell: (w) => w.title || 'Unknown role', sort: (w) => w.title ?? '' },
  { header: 'Company', cell: (w) => w.company || '—', sort: (w) => w.company ?? '' },
  { header: 'Date', cell: (w) => fullDate(w.created_at), sort: (w) => w.created_at },
  { header: 'Run with', cell: (w) => <Badge>{MODE_LABELS[w.mode]}</Badge> },
  {
    header: 'Status',
    cell: (w) => <StatusSelect id={w.id} status={w.status} label={w.title || 'this role'} />,
    sort: (w) => String(STATUSES.indexOf(w.status)),
  },
];

export function ApplicationTable({
  wires,
  empty = 'Craft a resume here or from the extension.',
}: {
  wires: WireItem[];
  empty?: string;
}) {
  const router = useRouter();
  const open = (w: WireItem) => router.push(`/tracker/${w.id}`);
  const [sorted, setSorted] = useState<{ header: string; down: boolean }>();
  const [size, setSize] = useState(10);
  const [wanted, setPage] = useState(0);

  const by = COLUMNS.find((c) => c.header === sorted?.header)?.sort;
  const ordered = by
    ? [...wires].sort((a, b) => by(a).localeCompare(by(b)) * (sorted!.down ? -1 : 1))
    : wires;
  const pages = Math.max(1, Math.ceil(wires.length / size));
  const page = Math.min(wanted, pages - 1);

  return (
    <div className="flex flex-1 flex-col gap-3">
      <div className="flex flex-1 flex-col overflow-x-auto rounded-lg border">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b">
              {COLUMNS.map((c) => (
                <th
                  key={c.header}
                  className="h-10 px-3 font-medium whitespace-nowrap"
                  aria-sort={sorted?.header === c.header ? (sorted.down ? 'descending' : 'ascending') : undefined}
                >
                  {c.sort ? (
                    <button
                      type="button"
                      onClick={() =>
                        setSorted({ header: c.header, down: sorted?.header === c.header && !sorted.down })
                      }
                    >
                      {c.header} {sorted?.header === c.header ? (sorted.down ? '↓' : '↑') : '↕'}
                    </button>
                  ) : (
                    c.header
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ordered.slice(page * size, (page + 1) * size).map((item) => (
              <tr
                key={item.id}
                onClick={() => open(item)}
                className="hover:bg-muted cursor-pointer border-b transition-colors last:border-b-0"
              >
                {COLUMNS.map((c, i) => (
                  <td key={c.header} className={cx('h-12 px-3', i === 0 && 'font-medium')}>
                    {i === 0 ? (
                      // a real button, so a row can be opened from the keyboard
                      <button type="button" className="text-left" onClick={() => open(item)}>
                        {c.cell(item)}
                      </button>
                    ) : (
                      c.cell(item)
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {!wires.length && (
          <EmptyState
            icon={Sparkles}
            title="Nothing here yet"
            message={empty}
            action={<ButtonLink href="/craft">Craft a resume</ButtonLink>}
          />
        )}
        {!!wires.length && (
          <div className="text-muted-foreground flex min-h-24 flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
            <p>Craft another resume here or from the extension.</p>
            <ButtonLink href="/craft" variant="outline">
              Craft a resume
            </ButtonLink>
          </div>
        )}
      </div>
      {wires.length > 10 && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="flex items-center gap-2">
            <Select
              className="!w-20"
              value={size}
              onChange={(e) => {
                setSize(Number(e.target.value));
                setPage(0);
              }}
            >
              {[10, 20, 50].map((n) => (
                <option key={n}>{n}</option>
              ))}
            </Select>
            Rows per page
          </label>
          <div className="flex items-center gap-2">
            <span>
              Page {page + 1} of {pages}
            </span>
            <Button variant="outline" size="sm" disabled={page === 0} onClick={() => setPage(page - 1)}>
              Previous
            </Button>
            <Button variant="outline" size="sm" disabled={page === pages - 1} onClick={() => setPage(page + 1)}>
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
