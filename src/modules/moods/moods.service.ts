import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { EntityManager } from '@mikro-orm/postgresql';
import { InjectRepository } from '@mikro-orm/nestjs';
import { EntityRepository } from '@mikro-orm/core';

import { Mood } from './entities/mood.entity';
import { UsersService } from '../users/users.service';
import { DateHelper, QueryHelper } from 'src/common/utils';
import { MoodCreateParams, MoodFindAllParams } from './interfaces';
import { MoodFindAllDto } from './dto/find-all-mood.dto';
import { plainToInstance } from 'class-transformer';
import { MoodDto } from './dto/mood.dto';
import { MoodUpdateParams } from './interfaces/mood-update-params.interfaces';

const MAX_AVAILABLE_DAYS_MOOD = 62;

@Injectable()
export class MoodsService {
  constructor(
    @InjectRepository(Mood)
    private readonly moodRepo: EntityRepository<Mood>,
    private readonly em: EntityManager,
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

    const existMoods = await this.moodRepo.count({
      user: mood.userId,
      createdAt: { $gte: dayStart, $lte: dayEnd },
    });

    if (existMoods) {
      throw new ConflictException('A record has already been created today.');
    }

    const entity = this.moodRepo.create({
      rating: mood.rating,
      user: mood.userId,
      createdAt: mood.createdAt,
    });
    await this.em.flush();
    return entity;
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
    const { limit, offset } = QueryHelper.getPagination(page, pageSize);
    const orderBy = QueryHelper.getSorting({ sortBy, sortOrder });
    const createdAt = QueryHelper.getDateRange(from, to);

    const where: Record<string, unknown> = { user: userId };
    if (createdAt) {
      where['createdAt'] = createdAt;
    }

    const [rows, count] = await this.moodRepo.findAndCount(where, {
      limit,
      offset,
      orderBy,
    });

    return {
      moods: plainToInstance(MoodDto, rows),
      total: count,
    };
  }

  async findUserMoodById(userId: string, moodId: string) {
    const mood = await this.moodRepo.findOne({ id: moodId, user: userId });
    if (!mood) {
      throw new NotFoundException('Mood is not found');
    }
    return mood;
  }

  async updateById({ id, userId, rating }: MoodUpdateParams) {
    const mood = await this.moodRepo.findOne({ id, user: userId });
    if (!mood) {
      throw new NotFoundException('Mood is not found');
    }
    mood.rating = rating;
    await this.em.flush();
    return mood;
  }
}
