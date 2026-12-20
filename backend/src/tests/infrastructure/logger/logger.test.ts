import { expect } from 'chai';
import { startTestApp, type TestApp } from '../../seed/app';

describe('logger', () => {
  let t: TestApp;
  before(async () => {
    t = await startTestApp();
  });
  after(() => t.close());

  it('logs the call site of each line', () => {
    t.app.deps.logger.info('probe');
    expect(JSON.parse(t.logs.at(-1)!).caller).to.match(
      /^src\/tests\/infrastructure\/logger\/logger\.test\.ts:\d+$/,
    );
  });
});
