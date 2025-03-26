import { AuthUser } from './auth-user.interface';
import { Request as ExpressRequest } from 'express';

export interface HttpRequest extends ExpressRequest {
  user: AuthUser;
  timezone: string;
}
