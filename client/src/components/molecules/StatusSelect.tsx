'use client';
import { STATUS_LABELS, STATUSES, type Status } from '@jumpjob/shared';
import { useSetStatus } from '@/api/queries';
import { Select } from '@/components/atoms/Input';
import { cx } from '@/utils/format';

export function StatusSelect({
  id,
  status,
  label,
  className,
}: {
  id: string;
  status: Status;
  label: string;
  className?: string;
}) {
  const setStatus = useSetStatus();
  return (
    <Select
      aria-label={`Status of ${label}`}
      value={status}
      onClick={(e) => e.stopPropagation()}
      onChange={(e) => setStatus.mutate({ id, status: e.target.value as Status })}
      className={cx('!h-8 !w-32 !px-2', className)}
    >
      {STATUSES.map((s) => (
        <option key={s} value={s}>
          {STATUS_LABELS[s]}
        </option>
      ))}
    </Select>
  );
}
