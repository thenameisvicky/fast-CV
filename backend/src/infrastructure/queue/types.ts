export interface MessageProducer {
  publish(queue: string, message: object): Promise<void>;
}

export interface MessageConsumer {
  consume(queue: string, handler: (message: unknown) => Promise<void>): Promise<void>;
}
