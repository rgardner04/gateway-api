import { Module } from '@nestjs/common';
import { LoggingInterceptor } from './interceptors/logging.interceptor';
import { EventPublisherModule } from 'src/event-publisher/event-publisher.module';

@Module({
  imports: [EventPublisherModule],
  providers: [LoggingInterceptor],
  exports: [LoggingInterceptor],
})
export class LoggingModule {}
