import type { LucideIcon } from 'lucide-react';

export function StatCard({
  label,
  value,
  detail,
  icon: Icon,
}: {
  label: string;
  value: string | number;
  detail: string;
  icon: LucideIcon;
}) {
  return (
    <div className="bg-card min-w-0 rounded-xl border p-5 shadow-xs">
      <div className="flex items-center justify-between gap-2">
        <p className="font-medium">{label}</p>
        <Icon size={16} className="text-muted-foreground" aria-hidden />
      </div>
      <p className="mt-2 truncate text-2xl font-bold tabular-nums">{value}</p>
      <p className="text-muted-foreground text-xs">{detail}</p>
    </div>
  );
}
