import { Inject, Injectable, Logger, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { ConfigService } from '@nestjs/config';
import {
  createProxyMiddleware,
  fixRequestBody,
  RequestHandler,
} from 'http-proxy-middleware';
import { EventPublisherService } from 'src/event-publisher/services/event-publisher.service';
import { EventBuilderService } from 'src/event-builder/services/event-builder.service';
import { GatewayLogsRoutingKey } from 'src/event-publisher/enums/gateway-logs-routing-key.enum';

@Injectable()
export class ProxyMiddleware implements NestMiddleware {
  private authProxy: RequestHandler;
  private authServiceUrl: string;

  constructor(
    @Inject(Logger) private readonly logger: Logger,
    private readonly configService: ConfigService,
    private readonly eventBuilderService: EventBuilderService,
    private readonly eventPublisherService: EventPublisherService,
  ) {
    this.authServiceUrl =
      this.configService.get<string>('AUTH_SERVICE_URL') ?? '';
    this.authProxy = createProxyMiddleware({
      target: this.authServiceUrl,
      changeOrigin: true,
      pathRewrite: { '^/api/': '/' },
      on: {
        proxyReq: (proxyReq, req, res) => {
          const proxyReqEvent = this.eventBuilderService.buildCommonEventFields(
            req as Request,
            GatewayLogsRoutingKey.GATEWAY_AUTH_PROXY_REQ,
          );
          void this.eventPublisherService.publishEvent(
            proxyReqEvent,
            GatewayLogsRoutingKey.GATEWAY_AUTH_PROXY_REQ,
          );
          fixRequestBody(proxyReq, req);
        },
        proxyRes: (proxyRes, req, res) => {
          const proxyResEvent = this.eventBuilderService.buildCommonEventFields(
            req as Request,
            GatewayLogsRoutingKey.GATEWAY_AUTH_PROXY_RES,
          );
          void this.eventPublisherService.publishEvent(
            proxyResEvent,
            GatewayLogsRoutingKey.GATEWAY_AUTH_PROXY_RES,
          );
        },
        error: (error, req, res) => {
          const proxyErrEvent = this.eventBuilderService.buildErrorEvent(
            req as Request,
            error,
            0,
            GatewayLogsRoutingKey.GATEWAY_AUTH_PROXY_ERR,
          );
          void this.eventPublisherService.publishEvent(
            proxyErrEvent,
            GatewayLogsRoutingKey.GATEWAY_AUTH_PROXY_ERR,
          );
        },
      },
    });
  }
  async use(req: Request, res: Response, next: NextFunction) {
    if (req.path.startsWith('/api/auth')) {
      await this.authProxy(req, res, next);
    }
  }
}
