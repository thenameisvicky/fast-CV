import type { ConfirmChannel } from 'amqplib';
import { declareQueue, type QueueConnection } from './connection';
import type { MessageProducer } from './types';

export class Producer implements MessageProducer {
  private readonly declared = new Set<string>();

  private constructor(
    private readonly channel: ConfirmChannel,
    private readonly prefix: string,
    private readonly retryDelayMs: number,
  ) {}

  static async create(connection: QueueConnection, prefix: string, retryDelayMs: number) {
    return new Producer(await connection.confirmChannel(), prefix, retryDelayMs);
  }

  async publish(queue: string, message: object): Promise<void> {
    const name = this.prefix + queue;
    if (!this.declared.has(name)) {
      await declareQueue(this.channel, name, this.retryDelayMs);
      this.declared.add(name);
    }
    this.channel.sendToQueue(name, Buffer.from(JSON.stringify(message)), {
      persistent: true,
      contentType: 'application/json',
    });
    await this.channel.waitForConfirms();
  }
}
