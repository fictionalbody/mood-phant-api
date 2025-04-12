import { AuthProvider } from 'src/common/constants';
import { TRoles } from 'src/configs/roles.config';

export interface CreateUserParams {
  firstName: string;
  lastName: string;
  password?: string;
  email: string;
  role: TRoles;
  provider: AuthProvider;
  providerId?: string;
}
