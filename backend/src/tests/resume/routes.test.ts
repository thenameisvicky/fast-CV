import { expect } from 'chai';
import sinon from 'sinon';
import { reply, startWireApp, type WireApp } from '../seed/wire';

describe('resume routes', () => {
  let app: WireApp;
  afterEach(async () => {
    sinon.restore();
    await app.t.close();
  });

  it('allows 5 creations a minute and 20 a day', async () => {
    const clock = sinon.useFakeTimers({ now: Date.now(), toFake: ['Date'] });
    app = await startWireApp({}, { paid: true });
    const { t, complete, managed } = app;
    complete.resolves(reply);
    for (let i = 1; i <= 20; i++) {
      expect((await managed()).status, `request ${i}`).to.equal(200);
      if (i % 5 === 0 && i < 20) {
        expect((await managed()).status, 'over the minute limit').to.equal(429);
        clock.tick(61_000);
      }
    }
    clock.tick(61_000);
    expect((await managed()).status).to.equal(429);
  });
});
