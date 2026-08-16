import {
  MiddlewareConsumer,
  Module,
  NestModule,
  RequestMethod,
} from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './auth/auth.module';
import { Logger } from '@nestjs/common';
import { LoggingModule } from './logging/logging.module';
import { EventPublisherModule } from './event-publisher/event-publisher.module';
import { EventBuilderModule } from './event-builder/event-builder.module';
import { ProxyModule } from './proxy/proxy.module';
import * as Joi from 'joi';
import { ProxyMiddleware } from './proxy/proxy.middleware';

@Module({
  imports: [
    AuthModule,
    ConfigModule.forRoot({
      isGlobal: true,
      validationSchema: Joi.object({
        PORT: Joi.number().default(3000),
        GLOBAL_PREFIX: Joi.string().required(),
        NODE_ENV: Joi.string()
          .valid('development', 'production', 'test')
          .default('development'),
        GATEWAY_VERSION: Joi.string().required(),
        RABBIT_MQ_URL: Joi.string().required(),
      }),
    }),
    LoggingModule,
    EventPublisherModule,
    EventBuilderModule,
    ProxyModule,
  ],
  controllers: [AppController],
  providers: [AppService, Logger],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer
      .apply(ProxyMiddleware)
      .forRoutes({ path: '*path', method: RequestMethod.ALL });
  }
}
