'use client';
import { useState } from 'react';
import { CalendarClock, Check, CreditCard, Package } from 'lucide-react';
import {
  describeError,
  PERIODS,
  PLANS,
  planFeatures,
  planOf,
  quote,
  REFUND_NOTE,
  rupees,
  TAX_NOTE,
  TOP_UP,
  type BillingPeriod,
} from '@jumpjob/shared';
import { useBilling } from '@/api/queries';
import { Badge } from '@/components/atoms/Badge';
import { Button } from '@/components/atoms/Button';
import { Card } from '@/components/atoms/Card';
import { Alert } from '@/components/molecules/Alert';
import { EmptyState } from '@/components/molecules/EmptyState';
import { Loader, useLoaded } from '@/components/molecules/Loader';
import { PageHeader } from '@/components/molecules/PageHeader';
import { StatCard } from '@/components/molecules/StatCard';
import { Tabs } from '@/components/molecules/Tabs';
import { fullDate } from '@/utils/format';

export default function Plan() {
  const { data: billing, error } = useBilling();
  const [period, setPeriod] = useState<BillingPeriod>('yearly');
  const loaded = useLoaded(!!billing);
  if (error) return <Alert>{describeError(error)}</Alert>;
  if (!loaded || !billing) return <Loader action="coins" label="Counting your credits" />;

  // A lapsed Go or Pro subscription has the Free limits.
  const current = planOf(billing.is_paid ? billing.plan : 'free');
  const billedLabel = PERIODS.find((p) => p.id === billing.billing_period)!.label;

  return (
    <>
      <PageHeader title="Plan and credits" />
      <div className="grid gap-4 @2xl:grid-cols-3">
        <StatCard
          label="Plan"
          icon={Package}
          value={current.name}
          detail={current.prices ? `${billedLabel} billing` : 'Own key or local model'}
        />
        <StatCard
          label="Credits left"
          icon={CreditCard}
          value={billing.credits_left}
          detail={
            current.limits.credits
              ? `Of ${current.limits.credits} this month`
              : 'Trial credits for managed AI'
          }
        />
        <StatCard
          label="Reset"
          icon={CalendarClock}
          value={billing.resets_on ? fullDate(billing.resets_on) : '—'}
          detail="Credits come monthly and do not roll over"
        />
      </div>

      <Card
        title="Plans"
        description="Every limit is per month, whichever way you pay."
        action={
          <Tabs
            label="Billing period"
            value={period}
            onChange={setPeriod}
            options={PERIODS.map((p) => ({ id: p.id, label: p.label }))}
          />
        }
      >
        <div className="grid gap-4 @4xl:grid-cols-3">
          {PLANS.map((p) => {
            const q = quote(p, period);
            const billed = PERIODS.find((x) => x.id === period)!.billed;
            const isCurrent = p.key === current.key;
            return (
              <section key={p.key} className="flex flex-col gap-4 rounded-lg border p-4">
                <header className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-semibold">{p.name}</h3>
                    <p className="text-2xl font-semibold">
                      {rupees(q.perMonth)}
                      <span className="text-muted-foreground text-sm font-medium">/month</span>
                    </p>
                    <p className="text-muted-foreground text-sm">
                      {!p.prices
                        ? 'Free forever'
                        : period === 'monthly'
                          ? billed
                          : `${rupees(q.total)} ${billed} · save ${q.save}%`}
                    </p>
                  </div>
                  {isCurrent && <Badge tone="solid">Current</Badge>}
                </header>
                <ul className="flex flex-1 flex-col gap-2">
                  {planFeatures(p).map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <Check size={16} className="mt-0.5 shrink-0" aria-hidden /> {f}
                    </li>
                  ))}
                </ul>
                {!isCurrent && p.prices && (
                  <Button disabled title="Payments are not open yet">
                    Coming soon
                  </Button>
                )}
              </section>
            );
          })}
        </div>
        <div className="text-muted-foreground mt-4 space-y-1 text-sm">
          <p>{TAX_NOTE}</p>
          <p>{REFUND_NOTE}</p>
        </div>
      </Card>

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-semibold">Top up credits</h2>
            <p className="text-muted-foreground">
              {TOP_UP.credits} credits for {rupees(TOP_UP.price)}, on Go and Pro.
            </p>
          </div>
          <Button disabled title="Payments are not open yet">
            Coming soon
          </Button>
        </div>
      </Card>

      <Card title="Recent managed use">
        {billing.usage.length ? (
          <ul className="divide-y rounded-lg border">
            {billing.usage.map((u) => (
              <li key={u.id} className="flex justify-between gap-3 p-3">
                <span className="font-medium">{u.model}</span>
                <span className="text-muted-foreground">
                  {fullDate(u.created_at)} · {u.credits_spent} credit{u.credits_spent === 1 ? '' : 's'}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            icon={CreditCard}
            title="No managed use yet"
            message="Each managed resume and the credits it used will be listed here."
          />
        )}
      </Card>
    </>
  );
}
