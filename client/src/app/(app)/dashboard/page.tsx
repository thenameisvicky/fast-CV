'use client';
import { Building2, CalendarCheck, Check, CreditCard, FileText, Plus } from 'lucide-react';
import Link from 'next/link';
import { describeError, planOf, STATUS_LABELS, STATUSES } from '@jumpjob/shared';
import { useMe, useResumes, useSettings, useWires } from '@/api/queries';
import { ButtonLink } from '@/components/atoms/Button';
import { Card } from '@/components/atoms/Card';
import { ApplicationTable } from '@/components/common/ApplicationTable';
import { Alert } from '@/components/molecules/Alert';
import { Loader, useLoaded } from '@/components/molecules/Loader';
import { PageHeader } from '@/components/molecules/PageHeader';
import { StatCard } from '@/components/molecules/StatCard';
import { cx, fullDate } from '@/utils/format';

export default function Overview() {
  const me = useMe();
  const wires = useWires();
  const resumes = useResumes();
  const settings = useSettings();

  const loaded = useLoaded(!!me.data && !!wires.data && !!resumes.data && !!settings.data);
  const error = me.error || wires.error || resumes.error || settings.error;
  if (error) return <Alert>{describeError(error)}</Alert>;
  if (!loaded || !me.data || !wires.data || !resumes.data || !settings.data) {
    return <Loader action="bars" label="Adding up your applications" />;
  }

  const list = wires.data;
  const own = resumes.data.filter((r) => !r.is_template);
  const count = (status: string) => list.filter((w) => w.status === status).length;
  const companies = new Set(list.map((w) => w.company?.toLowerCase()).filter(Boolean)).size;
  const most = Math.max(1, ...STATUSES.map(count));
  const todo = [
    { done: own.length > 0, label: 'Add your resume', href: '/resumes' },
    { done: Boolean(settings.data.default_provider), label: 'Choose your model', href: '/settings' },
    { done: list.length > 0, label: 'Craft your first resume', href: '/craft' },
  ];

  return (
    <>
      <PageHeader
        title="Overview"
        actions={
          <ButtonLink href="/craft">
            <Plus size={16} /> Craft a resume
          </ButtonLink>
        }
      />
      <div className="grid gap-4 @xl:grid-cols-2 @5xl:grid-cols-4">
        <StatCard label="Crafted" icon={FileText} value={list.length} detail="Resumes made for a job" />
        <StatCard
          label="In progress"
          icon={CalendarCheck}
          value={count('applied') + count('interview')}
          detail="Applied or interviewing"
        />
        <StatCard label="Companies" icon={Building2} value={companies} detail="Across your applications" />
        <StatCard
          label="Credits left"
          icon={CreditCard}
          value={me.data.credits_left}
          detail={
            me.data.resets_on
              ? `Resets ${fullDate(me.data.resets_on)}`
              : `${planOf(me.data.is_paid ? me.data.plan : 'free').name} plan`
          }
        />
      </div>

      <div className="grid gap-4 @4xl:grid-cols-[minmax(0,1fr)_320px]">
        <Card title="Applications by status">
          <ul className="space-y-3">
            {STATUSES.map((s) => (
              <li key={s} className="grid grid-cols-[6rem_minmax(0,1fr)_2rem] items-center gap-3">
                <span className="text-muted-foreground">{STATUS_LABELS[s]}</span>
                <span className="bg-muted h-2 rounded-full">
                  <span
                    className="grow-x bg-primary block h-full rounded-full"
                    style={{ width: `${(count(s) / most) * 100}%` }}
                  />
                </span>
                <span className="text-right font-medium tabular-nums">{count(s)}</span>
              </li>
            ))}
          </ul>
        </Card>
        <Card title="Setup">
          <ul className="flex flex-1 flex-col justify-between gap-1">
            {todo.map((t) => (
              <li key={t.label}>
                <Link href={t.href} className="hover:bg-muted flex items-center gap-3 rounded-md p-2">
                  <span
                    className={cx(
                      'grid size-5 shrink-0 place-items-center rounded-full border',
                      t.done && 'bg-primary text-primary-foreground border-primary',
                    )}
                  >
                    {t.done && <Check size={12} aria-hidden />}
                  </span>
                  <span className="flex-1">{t.label}</span>
                  <span className="text-muted-foreground text-xs">{t.done ? 'Done' : 'To do'}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <Card title="Recent applications" className="flex-1">
        <ApplicationTable wires={list.slice(0, 6)} />
      </Card>
    </>
  );
}
