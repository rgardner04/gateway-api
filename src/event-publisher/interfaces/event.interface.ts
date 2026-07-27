import { UUID } from 'node:crypto';

export interface Event {
  eventId: UUID;
  eventType: string;
  timestamp: string;

  user: {
    id: string;
    email: string;
    roles: string[];
  };

  request: {
    method: string;
    path: string;
    query: string;
    body: object;
    ip: string;
    userAgent: string;
  };

  response: {
    statusCode: string | null;
    latencyMs: number;
  };

  routing: {
    targetService: string;
  };

  meta: {
    environment: string;
    gatewayVersion: string;
  };
}
