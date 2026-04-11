import { ConfigService } from '@nestjs/config';
import { Paddle, Environment } from '@paddle/paddle-node-sdk';

export const PADDLE_CLIENT = 'PADDLE_CLIENT';

export const PaddleProvider = {
  provide: PADDLE_CLIENT,
  useFactory: (configService: ConfigService) => {
    return new Paddle(configService.get<string>('PADDLE_API_KEY')!, {
      environment:
        configService.get<string>('PADDLE_ENVIRONMENT') === 'sandbox'
          ? Environment.sandbox
          : Environment.production,
    });
  },
  inject: [ConfigService],
};
