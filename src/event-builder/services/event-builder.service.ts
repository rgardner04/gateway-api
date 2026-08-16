import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Request, Response } from 'express';
import { randomUUID } from 'node:crypto';
import { Event } from 'src/event-publisher/interfaces/event.interface';

@Injectable()
export class EventBuilderService {
  constructor(private readonly configService: ConfigService) {}

  buildEvent(
    req: Request,
    res: Response,
    latency: number,
    eventType: string,
  ): Event {
    return {
      ...this.buildCommonEventFields(req, eventType),
      response: {
        statusCode: res.statusCode,
        latencyMs: latency,
      },
    };
  }

  buildErrorEvent(
    req: Request,
    error: any,
    latency: number,
    eventType: string,
  ): Event {
    return {
      ...this.buildCommonEventFields(req, eventType),
      response: {
        statusCode: error?.response?.statusCode,
        latencyMs: latency,
      },
    };
  }

  buildCommonEventFields(req: Request, eventType: string): Event {
    return {
      eventId: randomUUID(),
      eventType: eventType,
      timestamp: new Date().toISOString(),
      user: {
        id: req?.user?.id as string,
        email: req?.user?.email as string,
        roles: req?.user?.roles as string[],
      },
      request: {
        method: req.method,
        path: req.path,
        query: req.query,
        body: (req.body as Record<string, any>) ?? {},
        ip: req.ip ?? '',
        userAgent: req.headers['user-agent'] ?? '',
      },
      routing: {
        targetService: '',
      },
      meta: {
        environment: this.configService.get<string>('NODE_ENV')!,
        gatewayVersion: this.configService.get<string>('GATEWAY_VERSION')!,
      },
    };
  }
}
