import { UUID } from 'node:crypto';

export interface Event {
  eventId?: UUID | undefined;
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
    query: object;
    body: object;
    ip: string;
    userAgent: string;
  };

  response?:
    | {
        statusCode: number | null;
        latencyMs: number;
      }
    | undefined;

  routing: {
    targetService: string;
  };

  meta: {
    environment: string;
    gatewayVersion: string;
  };
}
