import { Module, Logger } from '@nestjs/common';
import { EventPublisherService } from './services/event-publisher.service';

@Module({
  providers: [EventPublisherService, Logger],
  exports: [EventPublisherService],
})
export class EventPublisherModule {}
