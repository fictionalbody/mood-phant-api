import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Inject,
  Injectable,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Paddle } from '@paddle/paddle-node-sdk';

import { PADDLE_CLIENT } from '../paddle.provider';
import { PaddleRawRequest } from '../interfaces';

@Injectable()
export class PaddleWebhookGuard implements CanActivate {
  constructor(
    @Inject(PADDLE_CLIENT) private readonly paddle: Paddle,
    private readonly configService: ConfigService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<PaddleRawRequest>();
    const signatureHeader = request.headers['paddle-signature'];
    const signature = Array.isArray(signatureHeader)
      ? signatureHeader[0]
      : signatureHeader;
    const rawBody = request.rawBody?.toString('utf8');

    if (!signature || !rawBody) {
      throw new ForbiddenException('Missing Paddle signature or body');
    }

    try {
      const secretKey = this.configService.get<string>(
        'PADDLE_WEBHOOK_SECRET',
      )!;
      request.paddleEvent = await this.paddle.webhooks.unmarshal(
        rawBody,
        secretKey,
        signature,
      );
      return true;
    } catch {
      throw new ForbiddenException('Invalid Paddle webhook signature');
    }
  }
}
