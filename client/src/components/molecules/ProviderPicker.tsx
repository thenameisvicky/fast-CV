'use client';
import { KeyRound, Laptop, Lock, Sparkles, type LucideIcon } from 'lucide-react';
import type { Model, Provider, Settings } from '@jumpjob/shared';
import { Badge } from '@/components/atoms/Badge';
import { Input, Select } from '@/components/atoms/Input';
import { cx } from '@/utils/format';
import { Field } from './Field';

const OPTIONS: { id: Provider; title: string; text: string; icon: LucideIcon }[] = [
  { id: 'managed', title: 'Managed', text: 'We run the model. Uses your credits.', icon: Sparkles },
  { id: 'gemini', title: 'Gemini key', text: 'Your own Google key.', icon: KeyRound },
  { id: 'openai', title: 'OpenAI key', text: 'Your own OpenAI key.', icon: KeyRound },
  { id: 'anthropic', title: 'Anthropic key', text: 'Your own Anthropic key.', icon: KeyRound },
  { id: 'local', title: 'Local model', text: 'Ollama on your own computer.', icon: Laptop },
];

export interface Choice {
  provider: Provider;
  model: string;
  localUrl: string;
}

export const choiceFrom = (s: Settings, locked: boolean): Choice => {
  const provider = s.default_provider ?? (locked ? 'local' : 'managed');
  return {
    provider: locked && provider === 'managed' ? 'local' : provider,
    model: s.default_model ?? '',
    localUrl: s.local_llm_url ?? 'http://127.0.0.1:11434',
  };
};

export const settingsBody = (c: Choice, models: Model[]) => ({
  default_provider: c.provider,
  default_model:
    c.provider === 'managed'
      ? (models.find((m) => m.id === c.model)?.id ?? models[0]?.id ?? null)
      : c.model.trim() || null,
  local_llm_url: c.provider === 'local' ? c.localUrl : null,
});

export function ProviderPicker({
  value,
  onChange,
  models,
  locked,
}: {
  value: Choice;
  onChange: (next: Choice) => void;
  models: Model[];
  locked: boolean;
}) {
  return (
    <div className="@container flex flex-1 flex-col gap-5">
      <div role="radiogroup" aria-label="Model provider" className="grid flex-1 auto-rows-fr gap-3 @md:grid-cols-2">
        {OPTIONS.map((o) => {
          const disabled = locked && o.id === 'managed';
          const selected = value.provider === o.id;
          const Icon = disabled ? Lock : o.icon;
          return (
            <button
              key={o.id}
              type="button"
              role="radio"
              aria-checked={selected}
              disabled={disabled}
              onClick={() => onChange({ ...value, provider: o.id, model: '' })}
              className={cx(
                'flex items-center gap-3 rounded-xl border-[1.5px] p-4 transition-colors text-left last:@md:col-span-2 disabled:cursor-not-allowed disabled:opacity-60',
                selected ? 'box' : 'hover:border-foreground',
              )}
            >
              <Icon size={18} aria-hidden />
              <span>
                <span className="flex flex-wrap items-center gap-2 font-medium">
                  {o.title}
                  {disabled && <Badge tone="dashed">Needs a plan</Badge>}
                </span>
                <span className="text-muted-foreground text-xs">{o.text}</span>
              </span>
            </button>
          );
        })}
      </div>

      {value.provider === 'managed' ? (
        <Field label="Model">
          <Select value={value.model} onChange={(e) => onChange({ ...value, model: e.target.value })}>
            {models.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </Select>
        </Field>
      ) : (
        <Field
          label="Model name (optional)"
          hint={
            value.provider === 'local'
              ? undefined
              : 'You enter the API key in the extension. It stays in your browser.'
          }
        >
          <Input value={value.model} onChange={(e) => onChange({ ...value, model: e.target.value })} />
        </Field>
      )}
      {value.provider === 'local' && (
        <Field label="Ollama address">
          <Input
            type="url"
            value={value.localUrl}
            onChange={(e) => onChange({ ...value, localUrl: e.target.value })}
          />
        </Field>
      )}
    </div>
  );
}
