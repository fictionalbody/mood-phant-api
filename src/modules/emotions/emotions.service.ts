import { BadRequestException, Injectable } from '@nestjs/common';

import { EntityManager } from '@mikro-orm/postgresql';
import { InjectRepository } from '@mikro-orm/nestjs';
import { EntityRepository } from '@mikro-orm/core';

import { Emotion } from './entities/emotion.entity';
import { EmotionDict } from './entities/emotion-dict.entity';
import { DateHelper, QueryHelper } from 'src/common/utils';
import { plainToInstance } from 'class-transformer';
import { EmotionDto } from './dto/emotion.dto';
import { EmotionFindAllParams } from './interfaces';
import { FrequentEmotionDto } from './dto';

@Injectable()
export class EmotionsService {
  constructor(
    @InjectRepository(Emotion)
    private readonly emotionRepo: EntityRepository<Emotion>,
    @InjectRepository(EmotionDict)
    private readonly emotionDictRepo: EntityRepository<EmotionDict>,
    private readonly em: EntityManager,
  ) {}

  async createMany({
    userId,
    emotions,
    timezone,
    createdAt,
  }: {
    userId: string;
    emotions: string[];
    timezone: string;
    createdAt: Date;
  }) {
    const uniqueEmotionsSet = new Set(emotions);

    const { dayStart, dayEnd } = DateHelper.getZoneStartAndEndOfDay(
      DateHelper.dayjs(createdAt),
      timezone,
    );

    const existing = await this.emotionRepo.find(
      {
        user: userId,
        emotion: { $in: Array.from(uniqueEmotionsSet) },
        createdAt: { $gte: dayStart, $lte: dayEnd },
      },
      { fields: ['emotion'] },
    );

    for (const e of existing) {
      uniqueEmotionsSet.delete(e.emotion.id);
    }

    if (uniqueEmotionsSet.size === 0) {
      throw new BadRequestException('All emotions already exist for today');
    }

    const entities = Array.from(uniqueEmotionsSet).map((emotionId) =>
      this.emotionRepo.create({ user: userId, emotion: emotionId, createdAt }),
    );
    await this.em.flush();
    return entities;
  }

  async updateMany({
    userId,
    emotions,
    timezone,
    createdAt,
  }: {
    userId: string;
    emotions: string[];
    timezone: string;
    createdAt: Date;
  }) {
    const uniqueEmotions = Array.from(new Set(emotions));

    const { dayStart, dayEnd } = DateHelper.getZoneStartAndEndOfDay(
      DateHelper.dayjs(createdAt),
      timezone,
    );

    await this.em.nativeDelete(Emotion, {
      user: userId,
      createdAt: { $gte: dayStart, $lte: dayEnd },
    });

    if (uniqueEmotions.length === 0) {
      return [];
    }

    const entities = uniqueEmotions.map((emotionId) =>
      this.emotionRepo.create({ user: userId, emotion: emotionId, createdAt }),
    );
    await this.em.flush();
    return entities;
  }

  async findAllUserEmotions({
    userId,
    page = 1,
    pageSize = 10,
    sortBy = 'createdAt',
    sortOrder = 'DESC',
    from,
    to,
  }: EmotionFindAllParams) {
    const violationReason = QueryHelper.getDateRangeViolationReason(
      from,
      to,
      62,
    );
    if (violationReason) {
      throw new BadRequestException(violationReason);
    }

    const { limit, offset } = QueryHelper.getPagination(page, pageSize);
    const orderBy = QueryHelper.getSorting({ sortBy, sortOrder });
    const createdAt = QueryHelper.getDateRange(from, to);

    const where: Record<string, unknown> = { user: userId };
    if (createdAt) {
      where['createdAt'] = createdAt;
    }

    const [rows, count] = await this.emotionRepo.findAndCount(where, {
      limit,
      offset,
      orderBy,
      populate: ['emotion'],
    });

    return {
      emotions: plainToInstance(EmotionDto, rows),
      total: count,
    };
  }

  async getEmotionsDict() {
    return this.emotionDictRepo.findAll();
  }

  async getFrequentUserEmotions({
    userId,
    from,
    to,
    limit = 3,
  }: {
    userId: string;
    from?: Date;
    to?: Date;
    limit?: number;
  }) {
    const knex = this.em.getKnex();

    let qb = knex('emotions as e')
      .select('e.emotionId', 'ed.name')
      .count('e.emotionId as count')
      .join('emotions_dict as ed', 'e.emotionId', 'ed.id')
      .where('e.userId', userId)
      .groupBy('e.emotionId', 'ed.id', 'ed.name')
      .orderBy('count', 'desc')
      .limit(limit);

    if (from) qb = qb.where('e.createdAt', '>=', from);
    if (to) qb = qb.where('e.createdAt', '<=', to);

    const results = await qb;

    const dtos = results.map((row: Record<string, unknown>) => ({
      emotionId: row['emotionId'],
      name: row['name'],
      count: Number(row['count']),
    }));

    return plainToInstance(FrequentEmotionDto, dtos);
  }
}
