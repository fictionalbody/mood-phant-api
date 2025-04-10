import { ConflictException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { User } from './entities/user.entity';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { QueryHelper } from 'src/common/utils/query-helper.util';
import { SortingOrder } from 'src/common/interfaces/sort.interface';
import { CreateUserParams } from './interfaces';

@Injectable()
export class UsersService {
  constructor(
    @InjectModel(User)
    private userModel: typeof User,
  ) {}

  // async getUserDailyEntry(userId: string, date: Date) {
  //   const start = dayjs(date).startOf('day').toDate();
  //   const end = dayjs(date).endOf('day').toDate();

  //   const user = await this.userModel.findByPk(userId, {
  //     attributes: ['id', 'firstName'],
  //     include: [
  //       {
  //         model: Mood,
  //         where: { createdAt: { [Op.between]: [start, end] } },
  //         required: false,
  //       },
  //       {
  //         model: Emotion,
  //         where: { createdAt: { [Op.between]: [start, end] } },
  //         required: false,
  //         include: [{ model: EmotionDict }],
  //       },
  //       {
  //         model: Thought,
  //         where: { createdAt: { [Op.between]: [start, end] } },
  //         required: false,
  //       },
  //     ],
  //   });

  //   return user;
  // }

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
    return this.userModel.findOne({ where: { id } });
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
