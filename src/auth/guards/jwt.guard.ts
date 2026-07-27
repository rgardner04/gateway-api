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

@Injectable()
export class JwtGuard implements CanActivate {
  constructor(
    @Inject(PUBLIC_KEY) private readonly publicKey: string,
    @Inject(Logger) private readonly logger: Logger,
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
      return true;
    } catch (error) {
      this.logger.error(`Failed to verify token: ${error}`);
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
