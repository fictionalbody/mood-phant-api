import { OAuthUser } from './oauth-user.interface';
import { Request } from 'express';

export interface OAuthRequest extends Request {
  user: OAuthUser;
}
