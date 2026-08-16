import { Module } from '@nestjs/common';
import { JwtGuard } from './guards/jwt.guard';
import { PublicKeyProvider } from './providers/public-key.provider';
import { Logger } from '@nestjs/common';
import { EventPublisherModule } from 'src/event-publisher/event-publisher.module';
import { EventBuilderModule } from 'src/event-builder/event-builder.module';
import { JwtService } from './guards/jwt.service';

@Module({
  imports: [EventPublisherModule, EventBuilderModule],
  providers: [PublicKeyProvider, JwtGuard, Logger, JwtService],
  exports: [PublicKeyProvider, JwtService],
})
export class AuthModule {}
