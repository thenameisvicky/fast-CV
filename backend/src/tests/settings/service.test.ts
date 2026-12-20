import { expect } from 'chai';
import { startTestApp, type TestApp } from '../seed/app';
import { RESUME } from '../seed/resume';
import { makePaid, signUp, type TestUser } from '../seed/users';

describe('settings service', () => {
  let t: TestApp;
  let user: TestUser;
  beforeEach(async () => {
    t = await startTestApp();
    user = await signUp(t);
  });
  afterEach(() => t.close());

  const create = (who: TestUser, name: string) =>
    t.request('POST', '/api/v1/resumes', { name, content: RESUME }, who.auth);

  it('keeps fields that are left out and clears those sent as null', async () => {
    const put = (body: object) => t.request('PUT', '/api/v1/settings', body, user.auth);
    await put({ default_model: 'm1', api_keys: { openai: 'sk-openai-secret' } });
    const kept = await put({ local_llm_url: 'http://127.0.0.1:11434' });
    expect(kept.body).to.include({ default_model: 'm1' });
    expect(kept.body.saved_keys).to.deep.equal(['openai']);
    const cleared = await put({ default_model: null, api_keys: { openai: null } });
    expect(cleared.body.default_model).to.equal(null);
    expect(cleared.body.saved_keys).to.deep.equal([]);
  });

  it('allows 3 resume variants on free, 10 on go and 20 on pro', async () => {
    for (const n of [1, 2, 3]) expect((await create(user, `r${n}`)).status).to.equal(201);
    const fourth = await create(user, 'r4');
    expect(fourth.status).to.equal(409);
    expect(fourth.body.error.code).to.equal('variant_limit');

    const go = await signUp(t, 'go@example.com');
    await makePaid(t, go.id, 'go');
    for (let n = 1; n <= 10; n++) expect((await create(go, `r${n}`)).status).to.equal(201);
    expect((await create(go, 'r11')).status).to.equal(409);

    const pro = await signUp(t, 'pro@example.com');
    await makePaid(t, pro.id, 'pro');
    for (let n = 1; n <= 20; n++) expect((await create(pro, `r${n}`)).status).to.equal(201);
    expect((await create(pro, 'r21')).status).to.equal(409);
  });

  it('refuses an upload that is not a PDF', async () => {
    const res = await t.request(
      'POST',
      '/api/v1/resumes/import',
      { pdf_base64: Buffer.from('hello world').toString('base64') },
      user.auth,
    );
    expect(res.status).to.equal(400);
    expect(res.body.error.fields).to.have.key('pdf_base64');
  });
});
