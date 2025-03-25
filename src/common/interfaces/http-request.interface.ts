import { Request as ExpressRequest } from 'express';
import { AuthUser } from './auth-user.interface';

export interface HttpRequest extends ExpressRequest {
  user: AuthUser;
}
