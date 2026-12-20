import type { TableModels, TableName } from '../tables';
import type { Condition, Increment } from './helper';

export type Row = Record<string, unknown>;
export type Column<T extends TableName> = keyof TableModels[T] & string;

export type Filter<T extends TableName> = {
  [C in Column<T>]?: TableModels[T][C] | Condition<NonNullable<TableModels[T][C]>>;
};

export type Where<T extends TableName> = Filter<T> | Filter<T>[];

export type Values<T extends TableName> = Partial<TableModels[T]>;

export type Changes<T extends TableName> = {
  [C in Column<T>]?: TableModels[T][C] | (TableModels[T][C] extends number ? Increment : never);
};

export interface ReadOptions {
  includeDeleted?: boolean;
}

export interface FindOptions<T extends TableName> extends ReadOptions {
  orderBy?: [column: Column<T>, direction: 'asc' | 'desc'][];
  limit?: number;
  forUpdate?: boolean;
}

export type Join = { [T in TableName]: { table: T; column: Column<T> } }[TableName];

export type Joined<T extends TableName, J extends Record<string, Join>> = TableModels[T] & {
  [Name in keyof J]: TableModels[J[Name]['table']];
};

export interface Store {
  find<T extends TableName>(
    table: T,
    where: Where<T>,
    options?: FindOptions<T>,
  ): Promise<TableModels[T][]>;
  findOne<T extends TableName>(
    table: T,
    where: Where<T>,
    options?: FindOptions<T>,
  ): Promise<TableModels[T] | undefined>;
  findJoined<T extends TableName, const J extends Record<string, Join>>(
    table: T,
    joins: J,
    where: Where<T>,
    options?: FindOptions<T>,
  ): Promise<Joined<T, J>[]>;
  count<T extends TableName>(table: T, where: Where<T>, options?: ReadOptions): Promise<number>;
  sum<T extends TableName>(
    table: T,
    column: Column<T>,
    where: Where<T>,
    options?: ReadOptions,
  ): Promise<number>;
  create<T extends TableName>(table: T, values: Values<T>): Promise<TableModels[T]>;
  createIfAbsent<T extends TableName>(
    table: T,
    values: Values<T>,
    unique: Column<T>,
  ): Promise<TableModels[T] | undefined>;
  upsert<T extends TableName>(
    table: T,
    values: Values<T>,
    unique: Column<T>,
  ): Promise<TableModels[T]>;
  update<T extends TableName>(
    table: T,
    changes: Changes<T>,
    where: Where<T>,
  ): Promise<TableModels[T][]>;
  delete<T extends TableName>(table: T, where: Where<T>): Promise<number>;
  newId(): Promise<string>;
}

export interface Transaction extends Store {
  lock(key: number): Promise<void>;
}

export interface Database extends Store {
  transaction<R>(work: (tx: Transaction) => Promise<R>): Promise<R>;
}
