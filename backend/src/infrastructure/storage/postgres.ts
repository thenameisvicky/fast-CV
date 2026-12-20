import { Pool, type PoolClient } from 'pg';
import type { TableModels, TableName } from '../tables';
import { Params, setSql, snake, toModel, whereSql } from './helper';
import type {
  Changes,
  Column,
  Database,
  FindOptions,
  Join,
  Joined,
  ReadOptions,
  Row,
  Transaction,
  Values,
  Where,
} from './types';

export class SqlStore implements Transaction {
  constructor(protected readonly client: Pool | PoolClient) {}

  async query<T extends object = Row>(sql: string, args: unknown[] = []): Promise<T[]> {
    const result = await this.client.query(sql, args);
    return result.rows.map((row: Row) => toModel(row) as T);
  }

  find<T extends TableName>(
    table: T,
    where: Where<T>,
    options: FindOptions<T> = {},
  ): Promise<TableModels[T][]> {
    const params = new Params();
    const sql = `SELECT * FROM ${table} ${whereSql(where, params, options)}${this.tail(options, params)}`;
    return this.query(sql, params.values);
  }

  async findOne<T extends TableName>(
    table: T,
    where: Where<T>,
    options: FindOptions<T> = {},
  ): Promise<TableModels[T] | undefined> {
    return (await this.find(table, where, { ...options, limit: 1 }))[0];
  }

  async findJoined<T extends TableName, const J extends Record<string, Join>>(
    table: T,
    joins: J,
    where: Where<T>,
    options: FindOptions<T> = {},
  ): Promise<Joined<T, J>[]> {
    const params = new Params();
    const names = Object.keys(joins);
    const joinSql = Object.values(joins).map(
      (join, i) =>
        `JOIN ${join.table} AS j${i} ON j${i}.${snake(join.column)} = main.id AND j${i}.is_active`,
    );
    const result = await this.client.query({
      text: `SELECT ${['main.*', ...names.map((_, i) => `j${i}.*`)].join(', ')}
             FROM ${table} AS main ${joinSql.join(' ')}
             ${whereSql(where, params, { ...options, prefix: 'main.' })}
             ${this.tail(options, params, 'main.')}`,
      values: params.values,
      rowMode: 'array',
    });
    return result.rows.map((values: unknown[]) => {
      const tables: Row[] = [];
      result.fields.forEach((field, i) => {
        if (i === 0 || field.columnID <= result.fields[i - 1]!.columnID) tables.push({});
        tables.at(-1)![field.name] = values[i];
      });
      const [main, ...joined] = tables.map(toModel);
      return { ...main, ...Object.fromEntries(names.map((name, i) => [name, joined[i]])) };
    }) as Joined<T, J>[];
  }

  async count<T extends TableName>(
    table: T,
    where: Where<T>,
    options: ReadOptions = {},
  ): Promise<number> {
    const params = new Params();
    const rows = await this.query<{ total: string }>(
      `SELECT count(*) AS total FROM ${table} ${whereSql(where, params, options)}`,
      params.values,
    );
    return Number(rows[0]!.total);
  }

  async sum<T extends TableName>(
    table: T,
    column: Column<T>,
    where: Where<T>,
    options: ReadOptions = {},
  ): Promise<number> {
    const params = new Params();
    const rows = await this.query<{ total: string }>(
      `SELECT coalesce(sum(${snake(column)}), 0) AS total
       FROM ${table} ${whereSql(where, params, options)}`,
      params.values,
    );
    return Number(rows[0]!.total);
  }

  async create<T extends TableName>(table: T, values: Values<T>): Promise<TableModels[T]> {
    return (await this.insert(table, values))[0]!;
  }

  async createIfAbsent<T extends TableName>(
    table: T,
    values: Values<T>,
    unique: Column<T>,
  ): Promise<TableModels[T] | undefined> {
    return (await this.insert(table, values, `ON CONFLICT (${snake(unique)}) DO NOTHING`))[0];
  }

  async upsert<T extends TableName>(
    table: T,
    values: Values<T>,
    unique: Column<T>,
  ): Promise<TableModels[T]> {
    const set = Object.keys(values).map((name) => `${snake(name)} = excluded.${snake(name)}`);
    const conflict = `ON CONFLICT (${snake(unique)}) DO UPDATE
      SET ${[...set, 'updated_at = now()'].join(', ')}`;
    return (await this.insert(table, values, conflict))[0]!;
  }

  update<T extends TableName>(
    table: T,
    changes: Changes<T>,
    where: Where<T>,
  ): Promise<TableModels[T][]> {
    const params = new Params();
    const set = setSql(changes, params);
    return this.query(
      `UPDATE ${table} SET ${set} ${whereSql(where, params)} RETURNING *`,
      params.values,
    );
  }

  async delete<T extends TableName>(table: T, where: Where<T>): Promise<number> {
    const params = new Params();
    const result = await this.client.query(
      `UPDATE ${table} SET is_active = false, updated_at = now() ${whereSql(where, params)}`,
      params.values,
    );
    return result.rowCount ?? 0;
  }

  async newId(): Promise<string> {
    return (await this.query<{ id: string }>('SELECT gen_random_uuid() AS id'))[0]!.id;
  }

  async lock(key: number): Promise<void> {
    await this.client.query('SELECT pg_advisory_xact_lock($1)', [key]);
  }

  private insert<T extends TableName>(
    table: T,
    values: Values<T>,
    conflict = '',
  ): Promise<TableModels[T][]> {
    const params = new Params();
    const marks = Object.values(values).map((value) => params.add(value));
    return this.query(
      `INSERT INTO ${table} (${Object.keys(values).map(snake).join(', ')})
       VALUES (${marks.join(', ')}) ${conflict} RETURNING *`,
      params.values,
    );
  }

  private tail<T extends TableName>(options: FindOptions<T>, params: Params, prefix = ''): string {
    const order = options.orderBy?.map(
      ([column, direction]) => `${prefix}${snake(column)} ${direction === 'desc' ? 'DESC' : 'ASC'}`,
    );
    return [
      order?.length ? ` ORDER BY ${order.join(', ')}` : '',
      options.limit === undefined ? '' : ` LIMIT ${params.add(options.limit)}`,
      options.forUpdate ? ` FOR UPDATE${prefix ? ' OF main' : ''}` : '',
    ].join('');
  }
}

export class Postgres extends SqlStore implements Database {
  private readonly pool: Pool;

  constructor(connectionString: string) {
    const pool = new Pool({ connectionString, max: 10 });
    super(pool);
    this.pool = pool;
  }

  onIdleError(listener: (err: Error) => void): void {
    this.pool.on('error', listener);
  }

  async ping(): Promise<void> {
    await this.pool.query('SELECT 1');
  }

  async checkTables(names: readonly string[]): Promise<void> {
    const rows = await this.query<{ name: string }>(
      `SELECT name FROM unnest($1::text[]) AS name
       WHERE to_regclass(quote_ident(name)) IS NULL`,
      [names],
    );
    if (rows.length) {
      throw new Error(`missing tables: ${rows.map((r) => r.name).join(', ')}. Run the migrations`);
    }
  }

  async transaction<R>(work: (tx: Transaction) => Promise<R>): Promise<R> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const result = await work(new SqlStore(client));
      await client.query('COMMIT');
      return result;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async close(): Promise<void> {
    await this.pool.end();
  }
}

export function isUniqueViolation(err: unknown): boolean {
  return (err as { code?: string } | null)?.code === '23505';
}
