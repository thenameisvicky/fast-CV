import { readFileSync } from 'node:fs';
import path from 'node:path';

const VIEWS_DIR = path.resolve('src/views');
const TAG = /\{\{#(\w+)\}\}([\s\S]*?)\{\{\/\1\}\}|\{\{(\w+)\}\}/g;

export type ViewValue = string | number | boolean | ViewData[] | string[];
export interface ViewData {
  [name: string]: ViewValue;
}

const ENTITIES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

const escapeHtml = (text: string) => text.replace(/[&<>"']/g, (c) => ENTITIES[c]!);

export function fillTemplate(template: string, data: ViewData): string {
  return template.replace(TAG, (_tag, section, inner, name) => {
    if (name) return escapeHtml(String(data[name] ?? ''));
    const value = data[section];
    if (!value) return '';
    if (!Array.isArray(value)) return fillTemplate(inner, data);
    return value
      .map((item) =>
        fillTemplate(inner, { ...data, ...(typeof item === 'string' ? { item } : item) }),
      )
      .join('');
  });
}

export function renderView(name: string, data: ViewData): string {
  return fillTemplate(readFileSync(path.join(VIEWS_DIR, `${name}.html`), 'utf8'), data);
}
