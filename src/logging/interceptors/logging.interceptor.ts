import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { Observable, tap, catchError } from 'rxjs';
import { EventPublisherService } from 'src/event-publisher/services/event-publisher.service';
import { EventBuilderService } from 'src/event-builder/services/event-builder.service';
import { GatewayLogsRoutingKey } from 'src/event-publisher/enums/gateway-logs-routing-key.enum';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  constructor(
    private readonly eventPublisherService: EventPublisherService,
    private readonly eventBuilderService: EventBuilderService,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request: Request = context.switchToHttp().getRequest();
    const requestStart = Date.now();

    const requestStartEvent = this.eventBuilderService.buildCommonEventFields(
      request,
      GatewayLogsRoutingKey.GATEWAY_REQUEST_RECEIVED,
    );
    void this.eventPublisherService.publishEvent(
      requestStartEvent,
      GatewayLogsRoutingKey.GATEWAY_REQUEST_RECEIVED,
    );

    return next.handle().pipe(
      tap((response: Response) => {
        const latency = Date.now() - requestStart;
        const requestCompletedEvent = this.eventBuilderService.buildEvent(
          request,
          response,
          latency,
          GatewayLogsRoutingKey.GATEWAY_REQUEST_COMPLETED,
        );
        void this.eventPublisherService.publishEvent(
          requestCompletedEvent,
          GatewayLogsRoutingKey.GATEWAY_REQUEST_COMPLETED,
        );
      }),
      catchError((error) => {
        const latency = Date.now() - requestStart;
        const requestFailedEvent = this.eventBuilderService.buildErrorEvent(
          request,
          error,
          latency,
          GatewayLogsRoutingKey.GATEWAY_REQUEST_FAILED,
        );
        void this.eventPublisherService.publishEvent(
          requestFailedEvent,
          GatewayLogsRoutingKey.GATEWAY_REQUEST_FAILED,
        );
        throw error;
      }),
    );
  }
}
