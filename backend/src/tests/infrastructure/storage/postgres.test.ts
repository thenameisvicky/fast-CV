import { expect } from 'chai';
import { Postgres } from '../../../infrastructure/storage/postgres';
import { TABLES } from '../../../infrastructure/tables';

describe('postgres', () => {
  it('finds every registered table after the migrations, and names a missing one', async () => {
    const db = new Postgres(process.env.DB_URI!);
    await db.checkTables(TABLES);
    const error = await db.checkTables([...TABLES, 'not_there']).catch((err: Error) => err);
    await db.close();
    expect((error as Error).message).to.contain('missing tables: not_there');
  });
});
