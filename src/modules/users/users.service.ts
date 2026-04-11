import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';

import { EntityManager } from '@mikro-orm/postgresql';
import { InjectRepository } from '@mikro-orm/nestjs';
import { EntityRepository, wrap } from '@mikro-orm/core';

import { User } from './entities/user.entity';
import { UpdateUserDto } from './dto/update-user.dto';
import { QueryHelper } from 'src/common/utils/query-helper.util';
import { SortingOrder } from 'src/common/interfaces/sort.interface';
import { CreateUserParams } from './interfaces';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly userRepo: EntityRepository<User>,
    private readonly em: EntityManager,
  ) {}

  async getUserWithEntitiesByPeriod(userId: string, from?: Date, to?: Date) {
    const violationReason = QueryHelper.getDateRangeViolationReason(
      from,
      to,
      31,
    );

    if (violationReason) {
      throw new BadRequestException(violationReason);
    }

    const createdAt = QueryHelper.getDateRange(from, to);

    return this.userRepo.findOne(
      { id: userId },
      {
        fields: ['id', 'firstName', 'lastName', 'role', 'email'],
        populate: ['moods', 'emotions', 'feelings'],
        populateWhere: createdAt
          ? {
              moods: { createdAt },
              emotions: { createdAt },
              feelings: { createdAt },
            }
          : {},
        populateOrderBy: {
          moods: { createdAt: 'DESC' },
          emotions: { createdAt: 'DESC' },
          feelings: { createdAt: 'DESC' },
        },
      },
    );
  }

  async createUser(createUserDto: CreateUserParams) {
    const existingUser = await this.userRepo.findOne({
      email: createUserDto.email,
    });

    if (existingUser) {
      throw new ConflictException('User with this email already exists');
    }

    const user = this.userRepo.create(createUserDto);
    await this.em.flush();
    return user;
  }

  async findAll(
    page: number = 1,
    pageSize: number = 10,
    sortBy: string = 'createdAt',
    sortOrder: SortingOrder = 'DESC',
  ) {
    const { limit, offset } = QueryHelper.getPagination(page, pageSize);
    const orderBy = QueryHelper.getSorting({ sortBy, sortOrder });

    const [users, total] = await this.userRepo.findAndCount(
      {},
      { limit, offset, orderBy },
    );

    return { users, total };
  }

  findOne(id: string) {
    return this.userRepo.findOne({ id });
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.userRepo.findOne({ email });
  }

  async update(id: string, updateUserDto: UpdateUserDto) {
    const user = await this.userRepo.findOne({ id });
    if (!user) return null;
    wrap(user).assign(updateUserDto);
    await this.em.flush();
    return user;
  }

  async remove(id: string) {
    return this.em.nativeDelete(User, { id });
  }

  async updateRefreshToken(
    userId: string,
    refreshToken: string | undefined,
  ): Promise<void> {
    await this.em.nativeUpdate(User, { id: userId }, { refreshToken });
  }

  async updatePassword(userId: string, newPassword: string): Promise<void> {
    await this.em.nativeUpdate(User, { id: userId }, { password: newPassword });
  }
}
