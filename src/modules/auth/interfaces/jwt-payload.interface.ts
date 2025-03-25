import { TRoles } from 'src/configs/roles.config';

export interface JwtPayload {
  sub: string;
  email: string;
  fullname: string;
  role: TRoles;
}
