import { ConflictException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { User } from './entities/user.entity';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { QueryHelper } from 'src/common/utils/query-helper.util';
import { SortingOrder } from 'src/common/interfaces/sort.interface';

@Injectable()
export class UsersService {
  constructor(
    @InjectModel(User)
    private userModel: typeof User,
  ) {}

  async create(createUserDto: CreateUserDto) {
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

  async findAll(
    page: number = 1,
    pageSize: number = 10,
    sortBy: string = 'createdAt',
    sortOrder: SortingOrder = 'DESC',
  ): Promise<{ users: User[]; total: number }> {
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
}
