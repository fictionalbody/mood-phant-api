import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { UsersService } from '../users/users.service';
import { Mood } from './entities/mood.entity';
import { InjectModel } from '@nestjs/sequelize';
import { DateHelper, QueryHelper } from 'src/common/utils';
import { Op, WhereOptions } from 'sequelize';
import { MoodCreateParams, MoodFindAllParams } from './interfaces';
import { MoodFindAllDto } from './dto/find-all-mood.dto';
import { plainToInstance } from 'class-transformer';
import { MoodDto } from './dto/mood.dto';
import { MoodUpdateParams } from './interfaces/mood-update-params.interfaces';

const MAX_AVAILABLE_DAYS_MOOD = 62;

@Injectable()
export class MoodsService {
  constructor(
    @InjectModel(Mood)
    private moodModel: typeof Mood,
    private readonly usersService: UsersService,
  ) {}
  async create(mood: MoodCreateParams) {
    const existingUser = await this.usersService.findOne(mood.userId);

    if (!existingUser) {
      throw new NotFoundException('User is not found');
    }

    const { dayStart, dayEnd } = DateHelper.getZoneStartAndEndOfDay(
      DateHelper.dayjs(mood.createdAt),
      mood.timezone,
    );

    const existMoods = await this.moodModel.count({
      where: {
        userId: mood.userId,
        createdAt: {
          [Op.between]: [dayStart, dayEnd],
        },
      },
    });

    if (existMoods)
      throw new ConflictException('A record has already been created today.');

    return this.moodModel.create(mood);
  }

  async findAllUserMoods({
    userId,
    page = 1,
    pageSize = 10,
    sortBy = 'createdAt',
    sortOrder = 'DESC',
    from,
    to,
  }: MoodFindAllParams): Promise<MoodFindAllDto> {
    const violationReason = QueryHelper.getDateRangeViolationReason(
      from,
      to,
      MAX_AVAILABLE_DAYS_MOOD,
    );
    if (violationReason) {
      throw new BadRequestException(violationReason);
    }

    const { limit, offset } = QueryHelper.getPagination(page, pageSize);
    const order = QueryHelper.getSorting({ sortBy, sortOrder });
    const createdAt = QueryHelper.getDateRange(from, to);

    const where: WhereOptions<Mood> = { userId };
    if (createdAt) {
      where.createdAt = createdAt;
    }

    const { count, rows } = await this.moodModel.findAndCountAll({
      where,
      limit,
      offset,
      order,
    });

    return {
      moods: plainToInstance(
        MoodDto,
        rows.map((row) => row.toJSON()),
      ),
      total: count,
    };
  }

  async findUserMoodById(userId: string, moodId: string) {
    const mood = await this.moodModel.findOne({
      where: { id: moodId, userId: userId },
    });
    if (!mood) {
      throw new NotFoundException(`Mood is not found`);
    }
    return mood;
  }

  async updateById({ id, userId, rating }: MoodUpdateParams) {
    const mood = await this.moodModel.findOne({
      where: { id, userId },
    });
    if (!mood) {
      throw new NotFoundException('Mood is not found');
    }
    mood.rating = rating;
    await mood.save();

    return mood;
  }
}
