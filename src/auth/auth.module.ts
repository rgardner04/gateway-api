import { Module } from '@nestjs/common';
import { JwtGuard } from './guards/jwt.guard';
import { PublicKeyProvider } from './providers/public-key.provider';
import { Logger } from '@nestjs/common';

@Module({
  providers: [PublicKeyProvider, JwtGuard, Logger],
  exports: [PublicKeyProvider],
})
export class AuthModule {}
