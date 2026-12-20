import { expect } from 'chai';
import sinon from 'sinon';
import { RESUME } from '../seed/resume';
import { startWireApp, type WireApp } from '../seed/wire';

describe('resume controller', () => {
  let app: WireApp;
  afterEach(async () => {
    sinon.restore();
    await app.t.close();
  });

  it('prints a PDF that imports back', async function () {
    this.timeout(60_000);
    app = await startWireApp();
    const { t, user } = app;
    const res = await fetch(`${t.url}/api/v1/wire/pdf`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...user.auth },
      body: JSON.stringify({ run: RESUME }),
    });
    expect(res.status).to.equal(200);
    const pdf = Buffer.from(await res.arrayBuffer());
    expect(pdf.subarray(0, 5).toString()).to.equal('%PDF-');

    const imported = await t.request(
      'POST',
      '/api/v1/resumes/import',
      { pdf_base64: pdf.toString('base64') },
      user.auth,
    );
    expect(imported.status, JSON.stringify(imported.body)).to.equal(200);
    expect(imported.body.name).to.equal(RESUME.name);

    // What the parser returns must be accepted when the client saves it.
    const saved = await t.request(
      'POST',
      '/api/v1/resumes',
      { name: imported.body.name, content: imported.body },
      user.auth,
    );
    expect(saved.status, JSON.stringify(saved.body)).to.equal(201);
  });
});
