'use client';
import { X } from 'lucide-react';
import type { ReactNode } from 'react';
import type { ResumeContent } from '@jumpjob/shared';
import { Button } from '@/components/atoms/Button';
import { Card } from '@/components/atoms/Card';
import { Input, Textarea } from '@/components/atoms/Input';
import { Field } from '@/components/molecules/Field';

const newId = (prefix: string) => `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
const replace = <T,>(list: T[], i: number, next: T) => list.map((x, n) => (n === i ? next : x));
const remove = <T,>(list: T[], i: number) => list.filter((_, n) => n !== i);

/** Drops the blanks left by typing. Call it before sending the content. */
export const tidy = (c: ResumeContent): ResumeContent => ({
  ...c,
  contacts: c.contacts?.map((x) => ({ ...x, url: x.url?.trim() || null })),
  skills: c.skills?.map((s) => ({ ...s, items: s.items.map((i) => i.trim()).filter(Boolean) })),
});

type Bullet = { id: string; text: string };

function Section<T extends object>({
  title,
  items = [],
  blank,
  onChange,
  children,
}: {
  title: string;
  items?: T[];
  blank: () => T;
  onChange: (items: T[]) => void;
  children: (item: T, set: (patch: Partial<T>) => void) => ReactNode;
}) {
  return (
    <Card
      title={title}
      action={
        <Button size="sm" variant="outline" onClick={() => onChange([...items, blank()])}>
          Add
        </Button>
      }
    >
      <div className="space-y-3">
        {items.length === 0 && <p className="text-muted-foreground">None added.</p>}
        {items.map((item, i) => (
          <div key={String((item as { id?: unknown }).id ?? i)} className="space-y-3 rounded-lg border p-4">
            {children(item, (patch) => onChange(replace(items, i, { ...item, ...patch })))}
            <div className="flex justify-end">
              <Button size="sm" variant="destructive" onClick={() => onChange(remove(items, i))}>
                Remove
              </Button>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

function Bullets({ bullets, onChange }: { bullets: Bullet[]; onChange: (next: Bullet[]) => void }) {
  return (
    <div className="space-y-2">
      {bullets.map((b, i) => (
        <div key={b.id} className="flex items-start gap-2">
          <Textarea
            aria-label="Bullet point"
            value={b.text}
            onChange={(e) => onChange(replace(bullets, i, { ...b, text: e.target.value }))}
          />
          <Button size="icon" variant="ghost" aria-label="Remove bullet" onClick={() => onChange(remove(bullets, i))}>
            <X size={16} />
          </Button>
        </div>
      ))}
      <Button size="sm" variant="outline" onClick={() => onChange([...bullets, { id: newId('b'), text: '' }])}>
        Add bullet
      </Button>
    </div>
  );
}

export function ResumeEditor({
  value,
  onChange,
}: {
  value: ResumeContent;
  onChange: (next: ResumeContent) => void;
}) {
  const set = (patch: Partial<ResumeContent>) => onChange({ ...value, ...patch });
  const text = (label: string, current: string, save: (v: string) => void) => (
    <Field label={label}>
      <Input value={current ?? ''} onChange={(e) => save(e.target.value)} />
    </Field>
  );
  const pair = 'grid gap-3 @lg:grid-cols-2';

  return (
    <div className="@container space-y-4">
      <Card title="Basics">
        <div className="space-y-3">
          {text('Full name', value.name, (name) => set({ name }))}
          {value.summary && (
            <Field label="Summary">
              <Textarea
                value={value.summary.text}
                onChange={(e) => set({ summary: { ...value.summary!, text: e.target.value } })}
              />
            </Field>
          )}
        </div>
      </Card>

      <Section
        title="Contacts"
        items={value.contacts}
        blank={() => ({ label: '', url: '' })}
        onChange={(contacts) => set({ contacts })}
      >
        {(c, patch) => (
          <div className={pair}>
            {text('Shown as', c.label, (label) => patch({ label }))}
            {text('Link (https:, mailto: or tel:)', c.url ?? '', (url) => patch({ url }))}
          </div>
        )}
      </Section>

      <Section
        title="Experience"
        items={value.experience}
        blank={() => ({ id: newId('e'), org: '', role: '', dates: '', location: '', bullets: [] })}
        onChange={(experience) => set({ experience })}
      >
        {(e, patch) => (
          <>
            <div className={pair}>
              {text('Role', e.role, (role) => patch({ role }))}
              {text('Company', e.org, (org) => patch({ org }))}
              {text('Dates', e.dates, (dates) => patch({ dates }))}
              {text('Location', e.location, (location) => patch({ location }))}
            </div>
            <Bullets bullets={e.bullets} onChange={(bullets) => patch({ bullets })} />
          </>
        )}
      </Section>

      <Section
        title="Projects"
        items={value.projects}
        blank={() => ({ id: newId('p'), name: '', stack: '', bullets: [] })}
        onChange={(projects) => set({ projects })}
      >
        {(p, patch) => (
          <>
            <div className={pair}>
              {text('Name', p.name, (name) => patch({ name }))}
              {text('Stack', p.stack, (stack) => patch({ stack }))}
            </div>
            <Bullets bullets={p.bullets} onChange={(bullets) => patch({ bullets })} />
          </>
        )}
      </Section>

      <Section
        title="Skills"
        items={value.skills}
        blank={() => ({ id: newId('s'), label: '', items: [] as string[] })}
        onChange={(skills) => set({ skills })}
      >
        {(s, patch) => (
          <>
            {text('Group', s.label, (label) => patch({ label }))}
            {/* split and join on the same character, so typing is not rewritten */}
            {text('Skills, separated by commas', s.items.join(','), (v) => patch({ items: v.split(',') }))}
          </>
        )}
      </Section>

      <Section
        title="Education"
        items={value.education}
        blank={() => ({ id: newId('d'), school: '', degree: '', dates: '', location: '' })}
        onChange={(education) => set({ education })}
      >
        {(d, patch) => (
          <div className={pair}>
            {text('School', d.school, (school) => patch({ school }))}
            {text('Degree', d.degree, (degree) => patch({ degree }))}
            {text('Dates', d.dates, (dates) => patch({ dates }))}
            {text('Location', d.location, (location) => patch({ location }))}
          </div>
        )}
      </Section>
    </div>
  );
}
