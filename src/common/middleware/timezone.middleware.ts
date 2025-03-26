import { Injectable, NestMiddleware } from '@nestjs/common';
import { NextFunction, Request, Response } from 'express';

@Injectable()
export class TimezoneMiddleware implements NestMiddleware {
  use(
    req: Request & { timezone?: string },
    _res: Response,
    next: NextFunction,
  ) {
    req.timezone = req.header('X-Timezone') || 'UTC';
    next();
  }
}
