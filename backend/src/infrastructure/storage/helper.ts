import type { Row } from './types';

const camel = (name: string) => name.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase());

export function snake(name: string): string {
  if (!/^[a-z][a-zA-Z0-9]*$/.test(name)) throw new Error(`invalid column name: ${name}`);
  return name.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);
}

export const toModel = (row: Row): Row =>
  Object.fromEntries(Object.entries(row).map(([k, v]) => [camel(k), v]));

export class Params {
  readonly values: unknown[] = [];

  add(value: unknown): string {
    const isJson = typeof value === 'object' && value !== null && !(value instanceof Date);
    this.values.push(isJson ? JSON.stringify(value) : value);
    return `$${this.values.length}`;
  }

  addList(values: readonly unknown[]): string {
    this.values.push(values);
    return `$${this.values.length}`;
  }
}

export class Condition<T> {
  declare protected readonly fits: T;
  constructor(readonly toSql: (column: string, params: Params) => string) {}
}

export const gt = <T>(value: T) => new Condition<T>((c, p) => `${c} > ${p.add(value)}`);
export const gte = <T>(value: T) => new Condition<T>((c, p) => `${c} >= ${p.add(value)}`);
export const lt = <T>(value: T) => new Condition<T>((c, p) => `${c} < ${p.add(value)}`);
export const lte = <T>(value: T) => new Condition<T>((c, p) => `${c} <= ${p.add(value)}`);
export const not = <T>(value: T) =>
  new Condition<T>((c, p) => `${c} IS DISTINCT FROM ${p.add(value)}`);
export const hasValue = new Condition<never>((c) => `${c} IS NOT NULL`);
export const oneOf = <T>(values: readonly T[]) =>
  new Condition<T>((c, p) => `${c} = ANY(${p.addList(values)})`);
export const allOf = <T>(...conditions: Condition<T>[]) =>
  new Condition<T>((c, p) => conditions.map((one) => one.toSql(c, p)).join(' AND '));

export class Increment {
  constructor(readonly by: number) {}
}
export const increment = (by: number) => new Increment(by);

function filterSql(filter: object, params: Params, prefix: string): string {
  const parts = Object.entries(filter).map(([name, value]) => {
    const column = prefix + snake(name);
    if (value === undefined) throw new Error(`no value for the condition on ${name}`);
    if (value === null) return `${column} IS NULL`;
    if (value instanceof Condition) return value.toSql(column, params);
    return `${column} = ${params.add(value)}`;
  });
  return parts.length ? parts.join(' AND ') : 'true';
}

export function whereSql(
  where: object | object[],
  params: Params,
  { includeDeleted = false, prefix = '' } = {},
): string {
  const filters = Array.isArray(where) ? where : [where];
  const any = filters.map((f) => `(${filterSql(f, params, prefix)})`).join(' OR ') || 'false';
  return `WHERE (${any})${includeDeleted ? '' : ` AND ${prefix}is_active`}`;
}

export function setSql(changes: object, params: Params): string {
  const parts = Object.entries(changes).map(([name, value]) => {
    const column = snake(name);
    return value instanceof Increment
      ? `${column} = ${column} + ${params.add(value.by)}`
      : `${column} = ${params.add(value)}`;
  });
  return [...parts, 'updated_at = now()'].join(', ');
}
