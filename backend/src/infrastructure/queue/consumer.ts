import type { Logger } from '../logger/logger';
import { declareQueue, type QueueConnection } from './connection';
import type { MessageConsumer } from './types';

const PREFETCH = 10;
const MAX_RETRIES = 3;

export class Consumer implements MessageConsumer {
  constructor(
    private readonly connection: QueueConnection,
    private readonly prefix: string,
    private readonly retryDelayMs: number,
    private readonly logger: Logger,
  ) {}

  /** Manual ack. A failure is retried after a delay, then moved to `<queue>.dead`. */
  async consume(queue: string, handler: (message: unknown) => Promise<void>): Promise<void> {
    const name = this.prefix + queue;
    const channel = await this.connection.confirmChannel();
    await declareQueue(channel, name, this.retryDelayMs);
    await channel.prefetch(PREFETCH);
    await channel.consume(name, async (msg) => {
      if (!msg) return;
      try {
        await handler(JSON.parse(msg.content.toString('utf8')));
        channel.ack(msg);
      } catch (err) {
        const retries = Number(msg.properties.headers?.['x-retries'] ?? 0);
        const target = retries < MAX_RETRIES ? `${name}.retry` : `${name}.dead`;
        this.logger.error(
          { err, queue: name, retries, target },
          '[INTERNAL][QUEUE][CONSUME] handler failed',
        );
        channel.sendToQueue(target, msg.content, {
          persistent: true,
          headers: { 'x-retries': retries + 1 },
        });
        await channel.waitForConfirms();
        channel.ack(msg);
      }
    });
  }
}
