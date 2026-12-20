import { expect } from 'chai';
import { connect } from 'amqplib';
import sinon from 'sinon';
import { until, startWireApp, type WireApp } from '../../seed/wire';

describe('queue consumer', () => {
  let app: WireApp;
  afterEach(async () => {
    sinon.restore();
    await app.t.close();
  });

  it('moves a message it cannot save to the dead-letter queue', async () => {
    app = await startWireApp();
    const { t } = app;
    const queue = `${process.env.QUEUE_PREFIX}wire.saved`;
    await t.app.deps.resumeService['deps'].producer.publish('wire.saved', { wireId: 'not-a-uuid' });
    const connection = await connect(process.env.RABBITMQ_URL!);
    const channel = await connection.createChannel();
    const dead = await until(
      () => channel.checkQueue(`${queue}.dead`),
      (q) => q.messageCount === 1,
    );
    await connection.close();
    expect(dead.messageCount).to.equal(1);
  });
});
