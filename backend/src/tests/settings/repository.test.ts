import { expect } from 'chai';
import { startTestApp, type TestApp } from '../seed/app';
import { RESUME } from '../seed/resume';
import { signUp, type TestUser } from '../seed/users';

const TEMPLATE_ID = '00000000-0000-4000-8000-000000000001';

describe('settings repository', () => {
  let t: TestApp;
  let user: TestUser;
  beforeEach(async () => {
    t = await startTestApp();
    user = await signUp(t);
  });
  afterEach(() => t.close());

  const create = (who: TestUser, name: string) =>
    t.request('POST', '/api/v1/resumes', { name, content: RESUME }, who.auth);

  it('keeps the limit under parallel requests', async () => {
    const results = await Promise.all([1, 2, 3, 4, 5, 6].map((n) => create(user, `r${n}`)));
    expect(results.filter((r) => r.status === 201)).to.have.length(3);
  });

  it('shows the template to everyone but lets nobody change it', async () => {
    const list = await t.request('GET', '/api/v1/resumes', undefined, user.auth);
    expect(list.body.map((r: { id: string }) => r.id)).to.include(TEMPLATE_ID);
    const res = await t.request(
      'PUT',
      `/api/v1/resumes/${TEMPLATE_ID}`,
      { name: 'x', content: RESUME },
      user.auth,
    );
    expect(res.status).to.equal(404);
  });

  it("hides another user's resume", async () => {
    const mine = await create(user, 'mine');
    const other = await signUp(t, 'other@example.com');
    const path = `/api/v1/resumes/${mine.body.id}`;
    expect((await t.request('GET', path, undefined, other.auth)).status).to.equal(404);
    expect((await t.request('DELETE', path, undefined, other.auth)).status).to.equal(404);
  });

  it('soft deletes', async () => {
    const mine = await create(user, 'mine');
    const path = `/api/v1/resumes/${mine.body.id}`;
    expect((await t.request('DELETE', path, undefined, user.auth)).status).to.equal(200);
    expect((await t.request('GET', path, undefined, user.auth)).status).to.equal(404);
    const rows = await t.app.deps.db.query(
      'SELECT id FROM userresumedetails WHERE id = $1 AND NOT is_active',
      [mine.body.id],
    );
    expect(rows).to.have.length(1);
  });
});
