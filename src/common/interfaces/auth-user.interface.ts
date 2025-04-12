import { AuthProvider } from '../constants';
import { TRoles } from 'src/configs/roles.config';

export interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  role: TRoles;
  provider: AuthProvider;
  providerId?: string;
}
