import {
  Injectable,
  Inject,
  OnModuleInit,
  OnModuleDestroy,
} from '@nestjs/common';
import { Event } from '../interfaces/event.interface';
import { Logger } from '@nestjs/common';
import { ChannelModel, Channel, connect } from 'amqplib';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class EventPublisherService implements OnModuleInit, OnModuleDestroy {
  private connection: ChannelModel;
  private channel: Channel;
  private static GATEWAY_LOGS_EXCHANGE_NAME: string = 'gateway.logs';
  private static GATEWAY_LOGS_EXCHANGE_TYPE: string = 'topic';

  constructor(
    @Inject(Logger) private readonly logger: Logger,
    private readonly configService: ConfigService,
  ) {}

  publishEvent(event: Event, routingKey: string): void {
    this.logger.log(
      `Preparing to publish gateway logs event: ${event.eventType}`,
    );
    const payload = JSON.stringify(event);
    this.channel.publish(
      EventPublisherService.GATEWAY_LOGS_EXCHANGE_NAME,
      routingKey,
      Buffer.from(payload),
      { persistent: true },
    );
  }

  private getRabbitMqUrl(): string {
    return this.configService.get<string>('RABBIT_MQ_URL') ?? '';
  }

  private async retryAction(
    action: Function,
    maxAttempts: number = 5,
    delay: number = 5000,
    intermittentErrorMessage: string | undefined,
    finalErrorMessage: string,
  ) {
    let attemptCount = 1;
    while (attemptCount <= maxAttempts) {
      try {
        return await action();
      } catch (error) {
        if (attemptCount === maxAttempts) {
          this.logger.error(
            `Attempt #${maxAttempts} - ${finalErrorMessage}: ${error}`,
          );
          throw error;
        }
        if (intermittentErrorMessage) {
          this.logger.error(
            `Attmept #${attemptCount} - ${intermittentErrorMessage}: ${error}`,
          );
        }
        await new Promise((resolve) => {
          setTimeout(() => resolve(undefined), delay);
        });
        attemptCount++;
      }
    }
  }

  private async connectToRabbitMq(): Promise<void> {
    if (this.connection) return;
    const rabbitMqUrl = this.getRabbitMqUrl();
    this.connection = await connect(rabbitMqUrl);
  }

  private async createChannel(): Promise<void> {
    if (this.channel) return;
    this.channel = await this.connection.createConfirmChannel();
    await this.channel.assertExchange(
      EventPublisherService.GATEWAY_LOGS_EXCHANGE_NAME,
      EventPublisherService.GATEWAY_LOGS_EXCHANGE_TYPE,
      {
        durable: true,
      },
    );
  }

  async onModuleInit() {
    try {
      await this.retryAction(
        async () => await this.connectToRabbitMq(),
        undefined,
        undefined,
        'Failed to connect to RabbitMQ',
        'Failed to connect to RabbitMQ after maximum attempts',
      );
      await this.retryAction(
        async () => await this.createChannel(),
        undefined,
        undefined,
        'Failed to create RabbitMQ channel',
        'Failed to create RabbitMQ channel after maximum attempts',
      );
    } catch (error) {
      this.logger.error(
        `Failed to initialize the event publisher module: ${error}`,
      );
    }
  }

  async onModuleDestroy() {
    await this.retryAction(
      () => this.channel.close(),
      3,
      1000,
      undefined,
      'Failed to close RabbitMQ channel after maximum attempts',
    );
    await this.retryAction(
      () => this.connection.close(),
      3,
      1000,
      undefined,
      'Failed to close RabbitMQ connection after maximum attempts',
    );
  }
}
