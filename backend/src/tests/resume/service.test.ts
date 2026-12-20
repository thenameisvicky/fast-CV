import { expect } from 'chai';
import sinon from 'sinon';
import { RESUME } from '../seed/resume';
import { COST, reply, until, startWireApp, type WireApp } from '../seed/wire';

describe('resume service', () => {
  let app: WireApp;
  afterEach(async () => {
    sinon.restore();
    await app.t.close();
  });

  it('charges a paid user, checks the reply and saves it through the queue', async () => {
    app = await startWireApp({}, { paid: true });
    const { t, complete, managed, wires, usage } = app;
    complete.resolves(reply);
    const res = await managed({ job_url: 'https://jobs.example.com/1', contact: 'hr@pay.co' });
    expect(res.status, JSON.stringify(res.body)).to.equal(200);
    expect(res.body.credits_left).to.equal(99);

    const { result } = res.body;
    expect(JSON.stringify(result.experience)).to.not.contain('Netflix');
    expect(result.skills[0].items).to.deep.equal(['SQL', 'Go']);
    expect(result.verification.rejected).to.not.be.empty;
    expect(result.gaps).to.deep.equal(['Kubernetes']);

    const [row] = await usage();
    expect(Number(row!.costUsd)).to.be.closeTo(COST, 1e-8);

    const list = await until(wires, (r) => r.body.length === 1);
    expect(list.body[0]).to.include({
      id: res.body.wire_id,
      mode: 'managed',
      title: 'Backend Engineer',
      job_url: 'https://jobs.example.com/1',
      contact: 'hr@pay.co',
    });
    expect(t.logs.join('')).to.not.contain('Kubernetes');
  });

  it('refuses a user with no subscription and no trial', async () => {
    app = await startWireApp();
    const { t, complete, managed } = app;
    const res = await managed();
    expect(res.status).to.equal(402);
    expect(res.body.error.code).to.equal('not_subscribed');
    expect(complete.called).to.equal(false);
  });

  it('refunds the credit when the provider fails', async () => {
    app = await startWireApp({}, { paid: true });
    const { t, user, complete, managed, usage } = app;
    complete.rejects(new Error('model provider returned 500'));
    expect((await managed()).status).to.equal(500);
    const me = await t.request('GET', '/api/v1/billing', undefined, user.auth);
    expect(me.body.credits_left).to.equal(100);
    expect((await usage())[0]!.isActive).to.equal(false);
  });

  it('refunds an unusable reply but still counts what it cost', async () => {
    app = await startWireApp({ DAILY_SPEND_LIMIT_USD: String(COST) }, { paid: true });
    const { t, complete, managed } = app;
    complete.resolves({ ...reply, text: 'no json here' });
    const res = await managed();
    expect(res.status).to.equal(502);
    expect(res.body.error.code).to.equal('model_error');
    const next = await managed();
    expect(next.status).to.equal(503);
    expect(complete.callCount).to.equal(1);
  });

  it('can be switched off', async () => {
    app = await startWireApp({ MANAGED_ENABLED: 'false' });
    const { t, complete, managed } = app;
    expect((await managed()).status).to.equal(503);
    expect(complete.called).to.equal(false);
  });

  it('saves an own-key result without ever taking the key', async () => {
    app = await startWireApp();
    const { t, user, resumeId, wires } = app;
    const res = await t.request(
      'POST',
      '/api/v1/wire/save',
      {
        resume_id: resumeId,
        provider: 'openai',
        model: 'some-model',
        mode: 'byo',
        result: { ...RESUME, jd: { title: 'SRE', company: null, keywords: ['Go', 'Kubernetes'] } },
        api_key: 'sk-should-be-dropped',
      },
      user.auth,
    );
    expect(res.status, JSON.stringify(res.body)).to.equal(202);
    const list = await until(wires, (r) => r.body.length === 1);
    expect(list.body[0]).to.include({ mode: 'byo', title: 'SRE' });
    const full = await t.request('GET', `/api/v1/wires/${res.body.wire_id}`, undefined, user.auth);
    expect(full.body.result.verification.checked).to.be.greaterThan(0);
    expect(full.body.result.gaps).to.deep.equal(['Kubernetes']);
    expect(JSON.stringify(full.body) + t.logs.join('')).to.not.contain('sk-should-be-dropped');
  });
});
