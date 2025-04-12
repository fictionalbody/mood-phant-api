import { AuthProvider } from 'src/common/constants';

export interface OAuthUser {
  email: string;
  firstName: string;
  lastName: string;
  provider: AuthProvider;
  providerId: string;
}
