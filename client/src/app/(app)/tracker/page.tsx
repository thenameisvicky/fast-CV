'use client';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { describeError } from '@jumpjob/shared';
import { MAX_WIRES, useWires } from '@/api/queries';
import { ButtonLink } from '@/components/atoms/Button';
import { Input } from '@/components/atoms/Input';
import { ApplicationBoard } from '@/components/common/ApplicationBoard';
import { ApplicationTable } from '@/components/common/ApplicationTable';
import { Alert } from '@/components/molecules/Alert';
import { Loader, useLoaded } from '@/components/molecules/Loader';
import { PageHeader } from '@/components/molecules/PageHeader';
import { Tabs } from '@/components/molecules/Tabs';

export default function Tracker() {
  const { data, error } = useWires();
  const [view, setView] = useState<'board' | 'table'>('board');
  const [query, setQuery] = useState('');
  const loaded = useLoaded(!!data);

  if (error) return <Alert>{describeError(error)}</Alert>;
  if (!loaded || !data) return <Loader action="stages" label="Lining up your applications" />;
  const shown = data.filter((w) =>
    `${w.title} ${w.company}`.toLowerCase().includes(query.trim().toLowerCase()),
  );

  return (
    <>
      <PageHeader
        title="Job tracker"
        description={
          data.length >= MAX_WIRES
            ? `Your latest ${MAX_WIRES} applications`
            : 'Drag a card to change its status'
        }
        actions={
          <ButtonLink href="/craft">
            <Plus size={16} /> Craft a resume
          </ButtonLink>
        }
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs
          label="View"
          value={view}
          onChange={setView}
          options={[
            { id: 'board', label: 'Board' },
            { id: 'table', label: 'Table' },
          ]}
        />
        <Input
          aria-label="Search applications"
          placeholder="Search role or company"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="!w-64"
        />
      </div>
      {view === 'board' ? (
        <ApplicationBoard wires={shown} />
      ) : (
        <ApplicationTable wires={shown} empty={query ? 'No application matches your search.' : undefined} />
      )}
    </>
  );
}
