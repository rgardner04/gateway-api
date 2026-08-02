export enum GatewayLogsRoutingKey {
  GATEWAY_REQUEST_VALIDATED = 'gateway.request.validated',
  GATEWAY_AUTH_TOKEN_INVALID = 'gateway.auth.token.invalid',
  GATEWAY_REQUEST_RECEIVED = 'gateway.request.received',
  GATEWAY_REQUEST_COMPLETED = 'gateway.request.completed',
  GATEWAY_REQUEST_FAILED = 'gateway.request.failed',
}
