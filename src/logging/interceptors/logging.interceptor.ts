import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Request } from 'express';
import { Observable, tap, catchError } from 'rxjs';
import { Event } from 'src/event-publisher/interfaces/event.interface';
import { EventPublisherService } from 'src/event-publisher/services/event-publisher.service';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  constructor(private readonly eventPublisherService: EventPublisherService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request: Request = context.switchToHttp().getRequest();
    const requestStart = Date.now();

    return next.handle().pipe(
      tap((response) => {
        const latency = Date.now() - requestStart;
        const event = this.buildEvent(request, response, latency);
        this.eventPublisherService.publishEvent(event, 'gateway.*');
      }),
      catchError((error) => {
        const latency = Date.now() - requestStart;
        const event = this.buildErrorEvent(request, error, latency);
        this.eventPublisherService.publishEvent(event, 'gateway.*');
        throw error;
      }),
    );
  }

  private buildEvent(req, res, latency): Event {
    return {} as Event;
  }

  private buildErrorEvent(req, error, latency): Event {
    return {} as Event;
  }
}
