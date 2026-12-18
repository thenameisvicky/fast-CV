import { useMutation, useQuery } from '@tanstack/react-query';
import { STATUS_LABELS, STATUSES, type Status } from '@jumpjob/shared';
import { call } from '@/lib/rpc';
import { Alert, Button, control, cx, Empty } from './atoms';
import { openDashboard, queryClient } from './data';

export function TrackerTab() {
  const { data, error } = useQuery({ queryKey: ['wires'], queryFn: () => call('wires') });
  const move = useMutation({
    mutationFn: ({ id, status }: { id: string; status: Status }) => call('setStatus', id, status),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['wires'] }),
  });

  return (
    <div className="flex flex-1 flex-col gap-3">
      <Alert>{error?.message || move.error?.message}</Alert>
      {data && !data.length && <Empty title="Nothing tracked yet">Resumes you craft show up here.</Empty>}
      <ul className="divide-y rounded-lg border empty:hidden">
        {data?.slice(0, 10).map((w) => (
          <li key={w.id} className="flex items-center gap-2 p-2">
            <button type="button" className="min-w-0 flex-1 text-left" onClick={() => openDashboard(`/tracker/${w.id}`)}>
              <span className="block truncate font-medium">{w.title || 'Unknown role'}</span>
              <span className="text-muted-foreground block truncate text-xs">{w.company || 'Unknown company'}</span>
            </button>
            <select
              aria-label={`Status of ${w.title || 'this role'}`}
              className={cx(control, '!w-28 !px-1')}
              value={w.status}
              onChange={(e) => move.mutate({ id: w.id, status: e.target.value as Status })}
            >
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABELS[s]}
                </option>
              ))}
            </select>
          </li>
        ))}
      </ul>
      <Button variant="outline" onClick={() => openDashboard('/tracker')}>
        Open the job tracker
      </Button>
    </div>
  );
}
