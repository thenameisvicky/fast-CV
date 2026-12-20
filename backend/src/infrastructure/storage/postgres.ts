import { Pool, type PoolClient } from 'pg';
import type { TableName } from '../tables';
import type { Row, Store } from './types';

const camel = (name: string) => name.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase());
const snake = (name: string) => name.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);

export class SqlStore implements Store {
  constructor(protected readonly client: Pool | PoolClient) {}

  async query<T extends object = Row>(sql: string, args: unknown[] = []): Promise<T[]> {
    const result = await this.client.query(sql, args);
    return result.rows.map(
      (row: Row) => Object.fromEntries(Object.entries(row).map(([k, v]) => [camel(k), v])) as T,
    );
  }

  find<T>(table: TableName, where: string, args: unknown[] = [], orderBy?: string): Promise<T[]> {
    const order = orderBy ? ` ORDER BY ${orderBy}` : '';
    return this.query(
      `SELECT * FROM ${table} WHERE (${where}) AND is_active${order}`,
      args,
    ) as Promise<T[]>;
  }

  async create<T>(table: TableName, data: Row): Promise<T> {
    const keys = Object.keys(data);
    const rows = await this.query(
      `INSERT INTO ${table} (${keys.map(snake).join(', ')})
       VALUES (${keys.map((_, i) => `$${i + 1}`).join(', ')}) RETURNING *`,
      keys.map((k) => data[k]),
    );
    return rows[0] as T;
  }

  update<T>(table: TableName, data: Row, where: string, args: unknown[] = []): Promise<T[]> {
    const keys = Object.keys(data);
    const set = keys.map((k, i) => `${snake(k)} = $${args.length + i + 1}`);
    return this.query(
      `UPDATE ${table} SET ${[...set, 'updated_at = now()'].join(', ')}
       WHERE (${where}) AND is_active RETURNING *`,
      [...args, ...keys.map((k) => data[k])],
    ) as Promise<T[]>;
  }

  async delete(table: TableName, where: string, args: unknown[] = []): Promise<number> {
    const result = await this.client.query(
      `UPDATE ${table} SET is_active = false, updated_at = now() WHERE (${where}) AND is_active`,
      args,
    );
    return result.rowCount ?? 0;
  }
}

export class Postgres extends SqlStore {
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

  async transaction<T>(work: (store: Store) => Promise<T>): Promise<T> {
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
