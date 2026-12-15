import { connect, type ChannelModel, type Channel } from 'amqplib';

export class QueueConnection {
  private closing = false;

  private constructor(private readonly model: ChannelModel) {}

  /** `onLost` runs when the broker drops us; the process should exit and be restarted. */
  static async open(url: string, onLost: (err?: Error) => void): Promise<QueueConnection> {
    const connection = new QueueConnection(await connect(url));
    connection.model.on('error', () => undefined); // 'close' always follows
    connection.model.on('close', (err) => {
      if (!connection.closing) onLost(err);
    });
    return connection;
  }

  confirmChannel() {
    return this.model.createConfirmChannel();
  }

  channel(): Promise<Channel> {
    return this.model.createChannel();
  }

  async close(): Promise<void> {
    this.closing = true;
    await this.model.close();
  }
}

/** Work queue, delayed retry queue that dead-letters back into it, and dead-letter queue. */
export async function declareQueue(channel: Channel, queue: string, retryDelayMs: number) {
  await channel.assertQueue(queue, { durable: true });
  await channel.assertQueue(`${queue}.retry`, {
    durable: true,
    arguments: {
      'x-message-ttl': retryDelayMs,
      'x-dead-letter-exchange': '',
      'x-dead-letter-routing-key': queue,
    },
  });
  await channel.assertQueue(`${queue}.dead`, { durable: true });
}
