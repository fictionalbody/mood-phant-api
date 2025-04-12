import { AuthProvider } from 'src/common/constants';
import { TRoles } from 'src/configs/roles.config';

export interface JwtPayload {
  sub: string;
  email: string;
  fullName: string;
  role: TRoles;
  provider: AuthProvider;
  providerId?: string;
}
