import { expect } from 'chai';
import {
  allOf,
  gt,
  gte,
  hasValue,
  increment,
  lt,
  lte,
  not,
  oneOf,
} from '../../../infrastructure/storage/helper';
import { Postgres } from '../../../infrastructure/storage/postgres';
import type { Store } from '../../../infrastructure/storage/types';
import { TABLES } from '../../../infrastructure/tables';

describe('postgres', () => {
  let db: Postgres;
  let userId: string;
  beforeEach(async () => {
    db = new Postgres(process.env.DB_URI!);
    await db.query('DELETE FROM userdetails');
    userId = (await db.create('userdetails', { email: 'store@example.com' })).id;
  });
  afterEach(async () => {
    await db.query('DELETE FROM userdetails');
    await db.close();
  });

  const grant = (credits: number, expiresAt: Date | null = null, dedupeKey: string | null = null) =>
    db.create('credit_grants', {
      userId,
      credits,
      creditsRemaining: credits,
      reason: 'manual',
      expiresAt,
      dedupeKey,
    });

  it('finds every registered table after the migrations, and names a missing one', async () => {
    await db.checkTables(TABLES);
    const error = await db.checkTables([...TABLES, 'not_there']).catch((err: Error) => err);
    expect((error as Error).message).to.contain('missing tables: not_there');
  });

  it('filters with every condition, and with OR', async () => {
    const soon = new Date(Date.now() + 1000);
    for (const credits of [1, 2, 3]) await grant(credits, credits === 3 ? null : soon);
    const credits = async (where: Parameters<typeof db.find<'credit_grants'>>[1]) =>
      (await db.find('credit_grants', where, { orderBy: [['credits', 'desc']] })).map(
        (g) => g.credits,
      );
    expect(await credits({ credits: gt(1) })).to.deep.equal([3, 2]);
    expect(await credits({ credits: gte(2) })).to.deep.equal([3, 2]);
    expect(await credits({ credits: lt(2) })).to.deep.equal([1]);
    expect(await credits({ credits: lte(2) })).to.deep.equal([2, 1]);
    expect(await credits({ credits: not(2) })).to.deep.equal([3, 1]);
    expect(await credits({ credits: oneOf([1, 3]) })).to.deep.equal([3, 1]);
    expect(await credits({ credits: allOf(gt(1), lt(3)) })).to.deep.equal([2]);
    expect(await credits({ expiresAt: null })).to.deep.equal([3]);
    expect(await credits({ expiresAt: hasValue })).to.deep.equal([2, 1]);
    expect(await credits([{ credits: 1 }, { expiresAt: null }])).to.deep.equal([3, 1]);
    expect(await credits([])).to.deep.equal([]);
  });

  it('leaves soft-deleted rows out of everything unless asked', async () => {
    const { id } = await grant(5);
    await grant(7);
    expect(await db.delete('credit_grants', { id })).to.equal(1);
    expect(await db.count('credit_grants', { userId })).to.equal(1);
    expect(await db.sum('credit_grants', 'credits', { userId })).to.equal(7);
    expect(await db.findOne('credit_grants', { id })).to.equal(undefined);
    expect(await db.update('credit_grants', { credits: 9 }, { id })).to.deep.equal([]);
    const all = { includeDeleted: true };
    expect(await db.count('credit_grants', { userId }, all)).to.equal(2);
    expect(await db.sum('credit_grants', 'credits', { userId }, all)).to.equal(12);
    expect((await db.findOne('credit_grants', { id }, all))?.credits).to.equal(5);
  });

  it('creates once, upserts and adds without losing parallel changes', async () => {
    const { id } = await grant(1, null, 'once');
    const again = { userId, credits: 1, creditsRemaining: 1, reason: 'manual', dedupeKey: 'once' };
    expect(
      await db.createIfAbsent('credit_grants', { ...again, reason: 'manual' }, 'dedupeKey'),
    ).to.equal(undefined);
    await Promise.all(
      Array.from({ length: 10 }, () =>
        db.update('credit_grants', { creditsRemaining: increment(1) }, { id }),
      ),
    );
    expect((await db.findOne('credit_grants', { id }))?.creditsRemaining).to.equal(11);

    const save = (defaultModel: string) =>
      db.upsert('usersettingsdetails', { userId, defaultModel, apiKeys: { a: 'b' } }, 'userId');
    const first = await save('one');
    const second = await save('two');
    expect(second).to.deep.include({ id: first.id, defaultModel: 'two', apiKeys: { a: 'b' } });
  });

  it('keeps joined rows apart even when their columns share a name', async () => {
    const wire = await db.create('wires', { userId, result: { name: 'x' } });
    const joins = {
      llm: { table: 'llmproviderdetails', column: 'wireId' },
      source: { table: 'pointcontactemaildetails', column: 'wireId' },
    } as const;
    expect(await db.findJoined('wires', joins, { userId })).to.deep.equal([]);
    const llm = await db.create('llmproviderdetails', {
      wireId: wire.id,
      provider: 'p',
      model: 'm',
      mode: 'byo',
    });
    const source = await db.create('pointcontactemaildetails', { wireId: wire.id, contact: 'c' });
    const find = () => db.findJoined('wires', joins, { userId }, { limit: 5 });
    expect(await find()).to.deep.equal([{ ...wire, llm, source }]);
    await db.delete('llmproviderdetails', { id: llm.id });
    expect(await find()).to.deep.equal([]);
  });

  it('refuses a missing value and a column name that is not an identifier', async () => {
    const message = (run: () => Promise<unknown>) =>
      Promise.resolve()
        .then(run)
        .then(
          () => 'accepted',
          (err: Error) => err.message,
        );
    expect(await message(() => db.delete('userdetails', { id: undefined }))).to.contain('no value');
    const injected = { 'id = id OR true --': 1 } as object;
    expect(await message(() => db.find('userdetails', injected))).to.contain('invalid column');
  });

  it('is checked against the table models by the compiler', () => {
    const wrong = (store: Store) => [
      // @ts-expect-error unknown table
      store.find('users', {}),
      // @ts-expect-error unknown column in a filter
      store.find('wires', { emailAddress: 'x' }),
      // @ts-expect-error wrong type in a filter
      store.find('wires', { userId: 5 }),
      // @ts-expect-error wrong type in a condition
      store.find('credit_grants', { credits: gt('5') }),
      // @ts-expect-error unknown column in values
      store.create('wires', { owner: 'x' }),
      // @ts-expect-error value that the column does not allow
      store.update('subscriptions', { plan: 'gold' }, { userId: 'x' }),
      // @ts-expect-error only numbers can be incremented
      store.update('wires', { userId: increment(1) }, { id: 'x' }),
      // @ts-expect-error column of another table in a join
      store.findJoined('wires', { llm: { table: 'llmproviderdetails', column: 'jobUrl' } }, {}),
      // @ts-expect-error repositories cannot send handwritten SQL
      store.query('SELECT 1'),
    ];
    expect(wrong).to.be.a('function');
  });
});
