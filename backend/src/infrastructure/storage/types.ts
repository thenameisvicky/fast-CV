import type { TableName } from '../tables';

export type Row = Record<string, unknown>;

export interface Queryable {
  query<T extends object = Row>(sql: string, args?: unknown[]): Promise<T[]>;
}

/** `where` is a code constant using $1.. placeholders; never put request values in it. */
export interface Store extends Queryable {
  find<T>(table: TableName, where: string, args?: unknown[], orderBy?: string): Promise<T[]>;
  create<T>(table: TableName, data: Row): Promise<T>;
  update<T>(table: TableName, data: Row, where: string, args?: unknown[]): Promise<T[]>;
  delete(table: TableName, where: string, args?: unknown[]): Promise<number>;
}
