import {
  CanActivate,
  ExecutionContext,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtPayload, verify } from 'jsonwebtoken';
import { Request } from 'express';
import { Observable } from 'rxjs';
import { PUBLIC_KEY } from '../providers/public-key.provider';
import { Logger } from '@nestjs/common';
import { EventPublisherService } from 'src/event-publisher/services/event-publisher.service';
import { EventBuilderService } from 'src/event-builder/services/event-builder.service';
import { GatewayLogsRoutingKey } from 'src/event-publisher/enums/gateway-logs-routing-key.enum';

@Injectable()
export class JwtGuard implements CanActivate {
  constructor(
    @Inject(PUBLIC_KEY) private readonly publicKey: string,
    @Inject(Logger) private readonly logger: Logger,
    private readonly eventPublisherService: EventPublisherService,
    private readonly eventBuilderService: EventBuilderService,
  ) {}

  canActivate(
    context: ExecutionContext,
  ): boolean | Promise<boolean> | Observable<boolean> {
    const request = context.switchToHttp().getRequest<Request>();
    const token = this.extractToken(request);

    if (!token) {
      throw new UnauthorizedException('Missing Authorization header');
    }

    try {
      const payload = verify(token, this.publicKey) as JwtPayload;
      request.user = payload;
      const requestValidatedEvent =
        this.eventBuilderService.buildCommonEventFields(
          request,
          GatewayLogsRoutingKey.GATEWAY_REQUEST_VALIDATED,
        );
      void this.eventPublisherService.publishEvent(
        requestValidatedEvent,
        GatewayLogsRoutingKey.GATEWAY_REQUEST_VALIDATED,
      );
      return true;
    } catch (error) {
      this.logger.error(`Failed to verify token: ${error}`);
      const authTokenInvalidEvent =
        this.eventBuilderService.buildCommonEventFields(
          request,
          GatewayLogsRoutingKey.GATEWAY_AUTH_TOKEN_INVALID,
        );
      void this.eventPublisherService.publishEvent(
        authTokenInvalidEvent,
        GatewayLogsRoutingKey.GATEWAY_AUTH_TOKEN_INVALID,
      );
      throw new UnauthorizedException('Invalid or expired token');
    }
  }

  private extractToken(request: Request): string | null {
    const authHeader = request.headers['authorization'];
    if (!authHeader) return null;

    const [type, token] = authHeader.split(' ');
    return type === 'Bearer' ? token : null;
  }
}
