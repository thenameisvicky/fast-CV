import { expect } from 'chai';
import sinon from 'sinon';
import { signUp } from '../seed/users';
import { reply, until, startWireApp, type WireApp } from '../seed/wire';

describe('resume repository', () => {
  let app: WireApp;
  afterEach(async () => {
    sinon.restore();
    await app.t.close();
  });

  it('edits and deletes a saved result, only for its owner', async () => {
    app = await startWireApp({}, { paid: true });
    const { t, user, complete, managed, wires } = app;
    complete.resolves(reply);
    const { body } = await managed();
    await until(wires, (r) => r.body.length === 1);
    const path = `/api/v1/wires/${body.wire_id}`;

    const other = await signUp(t, 'other@example.com');
    for (const method of ['GET', 'DELETE']) {
      expect((await t.request(method, path, undefined, other.auth)).status).to.equal(404);
    }

    const edited = { ...body.result, summary: { id: 'sum', text: 'Led 12 teams at Google.' } };
    const res = await t.request('PUT', path, { result: edited }, user.auth);
    expect(res.status, JSON.stringify(res.body)).to.equal(200);
    expect(res.body.result.summary.text).to.equal('Led 12 teams at Google.');
    expect(res.body.result.verification.rejected).to.not.be.empty;

    expect((await t.request('DELETE', path, undefined, user.auth)).status).to.equal(200);
    expect((await wires()).body).to.deep.equal([]);
  });

  it('tracks an application through its statuses', async () => {
    app = await startWireApp({}, { paid: true });
    const { t, user, complete, managed, wires } = app;
    complete.resolves(reply);
    const { body } = await managed();
    const list = await until(wires, (r) => r.body.length === 1);
    expect(list.body[0].status).to.equal('saved');
    const path = `/api/v1/wires/${body.wire_id}`;

    const moved = await t.request('PUT', path, { status: 'interview' }, user.auth);
    expect(moved.status, JSON.stringify(moved.body)).to.equal(200);
    expect(moved.body.status).to.equal('interview');
    expect(moved.body.result.name).to.equal(body.result.name);
    expect((await wires()).body[0].status).to.equal('interview');

    expect((await t.request('PUT', path, { status: 'hired' }, user.auth)).status).to.equal(400);
    expect((await t.request('PUT', path, {}, user.auth)).status).to.equal(400);
    const other = await signUp(t, 'other@example.com');
    const theirs = await t.request('PUT', path, { status: 'offer' }, other.auth);
    expect(theirs.status).to.equal(404);
  });
});
