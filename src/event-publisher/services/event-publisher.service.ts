import {
  Injectable,
  Inject,
  OnModuleInit,
  OnModuleDestroy,
} from '@nestjs/common';
import { Event } from '../interfaces/event.interface';
import { Logger } from '@nestjs/common';
import { ChannelModel, ConfirmChannel, connect } from 'amqplib';
import { ConfigService } from '@nestjs/config';

interface BufferedEvent {
  event: Event;
  routingKey: string;
}

@Injectable()
export class EventPublisherService implements OnModuleInit, OnModuleDestroy {
  private connection: ChannelModel | null = null;
  private channel: ConfirmChannel | null = null;

  private isConnecting = false;
  private isDestroyed = false;

  private readonly buffer: BufferedEvent[] = [];
  private readonly MAX_BUFFER_SIZE = 1000;

  private static GATEWAY_LOGS_EXCHANGE_NAME: string = 'gateway.logs';
  private static GATEWAY_LOGS_EXCHANGE_TYPE: string = 'topic';

  constructor(
    @Inject(Logger) private readonly logger: Logger,
    private readonly configService: ConfigService,
  ) {}

  publishEvent(event: Event, routingKey: string): Promise<boolean> {
    if (!this.channel) {
      this.logger.warn(
        `Cannot publish event: [${event.eventType}]: RabbitMQ channel disconnected`,
      );
      this.bufferEvent(event, routingKey);
      return new Promise((resolve) => resolve(false));
    }
    this.logger.log(
      `Preparing to publish gateway logs event: ${event.eventType}`,
    );
    try {
      const payload = JSON.stringify(event);
      return new Promise((resolve) => {
        this.channel!.publish(
          EventPublisherService.GATEWAY_LOGS_EXCHANGE_NAME,
          routingKey,
          Buffer.from(payload),
          { persistent: true },
          (error) => {
            if (error) {
              this.logger.error(
                `Failed to publish event [${event.eventType}] to key [${routingKey}]: ${error}`,
              );
              return resolve(false);
            }
            this.logger.debug(
              `Published event [${event.eventType}] to key [${routingKey}]`,
            );
            return resolve(true);
          },
        );
      });
    } catch (error) {
      this.logger.error(`Unexpected publish failure: ${error}`);
      return new Promise((resolve) => resolve(false));
    }
  }

  private bufferEvent(event: Event, routingKey: string): void {
    if (this.buffer.length >= this.MAX_BUFFER_SIZE) {
      this.buffer.shift();
      this.logger.warn(
        `Buffer size reached max capacity: [${this.MAX_BUFFER_SIZE}]. Dropping the oldest log event`,
      );
    }
    this.buffer.push({ event, routingKey });
  }

  private async flushBuffer(): Promise<void> {
    if (this.buffer.length === 0 || !this.channel) return;
    this.logger.log(
      `Flushing ${this.buffer.length} buffered events to RabbitMQ`,
    );
    const eventsToFlush = [...this.buffer];
    this.buffer.length = 0;

    for (const bufferedEvent of eventsToFlush) {
      await this.publishEvent(bufferedEvent.event, bufferedEvent.routingKey);
    }
  }

  private getRabbitMqUrl(): string {
    return this.configService.get<string>('RABBIT_MQ_URL') ?? '';
  }

  private async ensureConnected(): Promise<void> {
    if (
      (this.connection && this.channel) ||
      this.isConnecting ||
      this.isDestroyed
    ) {
      return;
    }

    this.isConnecting = true;
    let delay = 2000;

    while (!this.connection || !this.channel) {
      if (this.isDestroyed) break;
      try {
        const rabbitMqUrl = this.getRabbitMqUrl();
        this.connection = await connect(rabbitMqUrl);

        this.connection.on('error', (error) => {
          this.logger.error(`RabbitMQ connection error: ${error}`);
        });

        this.connection.on('close', () => {
          this.logger.warn(
            'RabbitMQ connection lost. Cleaning up references...',
          );
          this.cleanup();
          void this.ensureConnected();
        });

        this.channel = await this.connection.createConfirmChannel();

        this.channel.on('error', (error) => {
          this.logger.error(`RabbitMQ channel error: ${error}`);
        });

        this.channel.on('close', () => {
          this.logger.warn(`RabbitMQ channel closed. Cleaning up reference...`);
          this.cleanup();
          void this.ensureConnected();
        });

        await this.channel.assertExchange(
          EventPublisherService.GATEWAY_LOGS_EXCHANGE_NAME,
          EventPublisherService.GATEWAY_LOGS_EXCHANGE_TYPE,
          { durable: true },
        );

        this.logger.log(
          'Successfully connected to RabbitMQ and declared exchange.',
        );

        await this.flushBuffer();
        break;
      } catch (error) {
        this.logger.error(
          `RabbitMQ connection attempt failed: ${error}. Retrying in ${delay / 1000}s...`,
        );
        await new Promise((resolve) => {
          setTimeout(resolve, delay);
        });
        delay = Math.min(delay * 2, 30000);
      }
    }
    this.isConnecting = false;
  }

  private cleanup(): void {
    this.channel = null;
    this.connection = null;
  }

  async onModuleInit() {
    await this.ensureConnected();
  }

  async onModuleDestroy() {
    this.isDestroyed = true;
    try {
      if (this.channel) {
        await this.channel.close();
      }
      if (this.connection) {
        await this.connection.close();
      }
    } catch (error) {
      this.logger.error(`Error during RabbitMQ cleanup: ${error}`);
    }
  }
}
