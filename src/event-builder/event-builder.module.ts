import { Module } from '@nestjs/common';
import { EventBuilderService } from './services/event-builder.service';

@Module({
  providers: [EventBuilderService],
  exports: [EventBuilderService],
})
export class EventBuilderModule {}
