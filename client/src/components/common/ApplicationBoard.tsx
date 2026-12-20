'use client';
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import { GripVertical } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { MODE_LABELS, STATUS_LABELS, STATUSES, type Status, type WireItem } from '@jumpjob/shared';
import { useSetStatus } from '@/api/queries';
import { Badge } from '@/components/atoms/Badge';
import { StatusSelect } from '@/components/molecules/StatusSelect';
import { cx, shortDate } from '@/utils/format';

const title = (w: WireItem) => w.title || 'Unknown role';

function Card({ wire, lifted }: { wire: WireItem; lifted?: boolean }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: wire.id });
  return (
    <article
      ref={lifted ? undefined : setNodeRef}
      {...(lifted ? {} : listeners)}
      className={cx(
        'space-y-2 p-3',
        lifted ? 'box rotate-2 cursor-grabbing' : 'pop bg-card cursor-grab rounded-xl border-[1.5px] transition-colors hover:border-foreground',
        isDragging && !lifted && 'opacity-40',
      )}
    >
      <div className="flex items-start gap-2">
        <Link href={`/tracker/${wire.id}`} className="min-w-0 flex-1 hover:underline">
          <span className="block truncate font-medium">{title(wire)}</span>
          <span className="text-muted-foreground block truncate">{wire.company || 'Unknown company'}</span>
        </Link>
        {!lifted && (
          <button type="button" aria-label={`Move ${title(wire)}`} className="text-muted-foreground" {...attributes}>
            <GripVertical size={16} />
          </button>
        )}
      </div>
      <div className="text-muted-foreground flex items-center justify-between text-xs">
        <Badge tone="muted">{MODE_LABELS[wire.mode]}</Badge>
        {shortDate(wire.created_at)}
      </div>
      {/* the way to move a card on a touch screen, without dragging */}
      <div onPointerDown={(e) => e.stopPropagation()}>
        <StatusSelect id={wire.id} status={wire.status} label={title(wire)} className="!w-full md:sr-only md:focus:not-sr-only" />
      </div>
    </article>
  );
}

function Column({ status, wires }: { status: Status; wires: WireItem[] }) {
  const { setNodeRef, isOver } = useDroppable({ id: status });
  return (
    <section
      ref={setNodeRef}
      aria-label={STATUS_LABELS[status]}
      className={cx(
        'bg-sidebar flex w-64 shrink-0 flex-col gap-2 rounded-xl border-[1.5px] p-2 transition-colors @5xl:w-auto @5xl:min-w-0 @5xl:flex-1',
        isOver && 'border-foreground bg-muted',
      )}
    >
      <h2 className="flex items-center justify-between px-1 py-1 font-semibold">
        {STATUS_LABELS[status]}
        <Badge tone="muted">{wires.length}</Badge>
      </h2>
      {wires.map((w) => (
        <Card key={w.id} wire={w} />
      ))}
      <p className="text-muted-foreground grid min-h-20 flex-1 place-items-center rounded-lg border border-dashed p-4 text-center">
        {wires.length ? 'Drop here' : 'Nothing here'}
      </p>
    </section>
  );
}

export function ApplicationBoard({ wires }: { wires: WireItem[] }) {
  const setStatus = useSetStatus();
  const [dragging, setDragging] = useState<WireItem>();
  const sensors = useSensors(
    // A few pixels of movement first, so a click on a card still opens it.
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor),
  );

  return (
    <DndContext
      id="tracker"
      sensors={sensors}
      onDragStart={({ active }) => setDragging(wires.find((w) => w.id === active.id))}
      onDragCancel={() => setDragging(undefined)}
      onDragEnd={({ active, over }) => {
        setDragging(undefined);
        const card = wires.find((w) => w.id === active.id);
        if (card && over && card.status !== over.id) {
          setStatus.mutate({ id: card.id, status: over.id as Status });
        }
      }}
    >
      <div className="flex flex-1 items-stretch gap-3 overflow-x-auto pb-2">
        {STATUSES.map((status) => (
          <Column key={status} status={status} wires={wires.filter((w) => w.status === status)} />
        ))}
      </div>
      <DragOverlay dropAnimation={null}>{dragging && <Card wire={dragging} lifted />}</DragOverlay>
    </DndContext>
  );
}
