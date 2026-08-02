import { Module } from '@nestjs/common';
import { LoggingInterceptor } from './interceptors/logging.interceptor';
import { EventPublisherModule } from 'src/event-publisher/event-publisher.module';
import { EventBuilderModule } from 'src/event-builder/event-builder.module';

@Module({
  imports: [EventPublisherModule, EventBuilderModule],
  providers: [LoggingInterceptor],
  exports: [LoggingInterceptor],
})
export class LoggingModule {}
