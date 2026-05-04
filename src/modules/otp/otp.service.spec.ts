import { EntityManager } from '@mikro-orm/postgresql';
import { getRepositoryToken } from '@mikro-orm/nestjs';
import { Test, TestingModule } from '@nestjs/testing';

import { PasswordService } from '../auth/password.service';
import { EmailService } from '../notification/email.service';
import { UsersService } from '../users/users.service';
import { Otp } from './entities/otp.entity';
import { OtpService } from './otp.service';

describe('OtpService', () => {
  let service: OtpService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OtpService,
        { provide: getRepositoryToken(Otp), useValue: {} },
        { provide: EntityManager, useValue: {} },
        { provide: EmailService, useValue: {} },
        { provide: PasswordService, useValue: {} },
        { provide: UsersService, useValue: {} },
      ],
    }).compile();

    service = module.get<OtpService>(OtpService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
