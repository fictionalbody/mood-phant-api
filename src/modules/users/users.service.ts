import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { User } from './entities/user.entity';
import { UpdateUserDto } from './dto/update-user.dto';
import { QueryHelper } from 'src/common/utils/query-helper.util';
import { SortingOrder } from 'src/common/interfaces/sort.interface';
import { CreateUserParams } from './interfaces';
import { Mood } from '../moods/entities/mood.entity';
import { Emotion } from '../emotions/entities/emotion.entity';
import { Feeling } from '../feelings/entities';

@Injectable()
export class UsersService {
  constructor(
    @InjectModel(User)
    private userModel: typeof User,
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
    const order = ['createdAt', 'DESC'] as const;

    return this.userModel.findByPk(userId, {
      attributes: ['id', 'firstName', 'lastName', 'role', 'email'],
      order: [
        [{ model: Mood, as: 'moods' }, ...order],
        [{ model: Emotion, as: 'emotions' }, ...order],
        [{ model: Feeling, as: 'feelings' }, ...order],
      ],
      include: [
        {
          model: Mood,
          as: 'moods',
          where: createdAt && { createdAt },
          required: false,
        },
        {
          model: Emotion,
          as: 'emotions',
          where: createdAt && { createdAt },
          required: false,
        },
        {
          model: Feeling,
          as: 'feelings',
          where: createdAt && { createdAt },
          required: false,
        },
      ],
    });
  }

  async createUser(createUserDto: CreateUserParams) {
    const existingUser = await this.userModel.findOne({
      where: { email: createUserDto.email },
    });

    if (existingUser) {
      throw new ConflictException('User with this email already exists');
    }

    return this.userModel.create({
      ...createUserDto,
    });
  }

  //TODO: ADD types for pagination
  async findAll(
    page: number = 1,
    pageSize: number = 10,
    sortBy: string = 'createdAt',
    sortOrder: SortingOrder = 'DESC',
  ) {
    const { limit, offset } = QueryHelper.getPagination(page, pageSize);
    const order = QueryHelper.getSorting({
      sortBy,
      sortOrder,
    });

    const { count, rows } = await this.userModel.findAndCountAll({
      limit,
      offset,
      order,
    });

    return { users: rows, total: count };
  }

  findOne(id: string) {
    return this.userModel.findOne({
      where: { id },
      attributes: ['id', 'firstName', 'lastName', 'role', 'email'],
    });
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.userModel.findOne({ where: { email } });
  }

  update(id: string, updateUserDto: UpdateUserDto) {
    return this.userModel.update(updateUserDto, { where: { id } });
  }

  remove(id: string) {
    return this.userModel.destroy({ where: { id } });
  }

  async updateRefreshToken(
    userId: string,
    refreshToken: string | undefined,
  ): Promise<void> {
    await this.userModel.update({ refreshToken }, { where: { id: userId } });
  }

  async updatePassword(userId: string, newPassword: string): Promise<void> {
    await this.userModel.update(
      { password: newPassword },
      { where: { id: userId } },
    );
  }
}
