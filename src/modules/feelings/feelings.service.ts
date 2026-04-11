import { BadRequestException, Injectable } from '@nestjs/common';

import { EntityManager } from '@mikro-orm/postgresql';
import { InjectRepository } from '@mikro-orm/nestjs';
import { EntityRepository } from '@mikro-orm/core';

import { Feeling } from './entities/feeling.entity';
import { FeelingDict } from './entities/feelings-dict.entity';
import { DateHelper, QueryHelper } from 'src/common/utils';
import { FeelingFindAllParams } from './interfaces';
import { plainToInstance } from 'class-transformer';
import { BestWorstFeelingDto, FeelingDto } from './dto';

@Injectable()
export class FeelingsService {
  constructor(
    @InjectRepository(Feeling)
    private readonly feelingRepo: EntityRepository<Feeling>,
    @InjectRepository(FeelingDict)
    private readonly feelingDictRepo: EntityRepository<FeelingDict>,
    private readonly em: EntityManager,
  ) {}

  async createMany({
    userId,
    feelings,
    timezone,
    createdAt,
  }: {
    userId: string;
    feelings: string[];
    timezone: string;
    createdAt: Date;
  }) {
    const uniqueFeelingsSet = new Set(feelings);

    const { dayStart, dayEnd } = DateHelper.getZoneStartAndEndOfDay(
      DateHelper.dayjs(createdAt),
      timezone,
    );

    const existing = await this.feelingRepo.find(
      {
        user: userId,
        feeling: { $in: Array.from(uniqueFeelingsSet) },
        createdAt: { $gte: dayStart, $lte: dayEnd },
      },
      { fields: ['feeling'] },
    );

    for (const e of existing) {
      uniqueFeelingsSet.delete(e.feeling.id);
    }

    if (uniqueFeelingsSet.size === 0) {
      throw new BadRequestException('All feelings already exist for today');
    }

    const entities = Array.from(uniqueFeelingsSet).map((feelingId) =>
      this.feelingRepo.create({ user: userId, feeling: feelingId, createdAt }),
    );
    await this.em.flush();
    return entities;
  }

  async updateMany({
    userId,
    feelings,
    timezone,
    createdAt,
  }: {
    userId: string;
    feelings: string[];
    timezone: string;
    createdAt: Date;
  }) {
    const uniqueFeelings = Array.from(new Set(feelings));

    const { dayStart, dayEnd } = DateHelper.getZoneStartAndEndOfDay(
      DateHelper.dayjs(createdAt),
      timezone,
    );

    await this.em.nativeDelete(Feeling, {
      user: userId,
      createdAt: { $gte: dayStart, $lte: dayEnd },
    });

    if (uniqueFeelings.length === 0) {
      return [];
    }

    const entities = uniqueFeelings.map((feelingId) =>
      this.feelingRepo.create({ user: userId, feeling: feelingId, createdAt }),
    );
    await this.em.flush();
    return entities;
  }

  async findAllUserFeelings({
    userId,
    page = 1,
    pageSize = 10,
    sortBy = 'createdAt',
    sortOrder = 'DESC',
    from,
    to,
  }: FeelingFindAllParams) {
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

    const [rows, count] = await this.feelingRepo.findAndCount(where, {
      limit,
      offset,
      orderBy,
      populate: ['feeling'],
    });

    return {
      feelings: plainToInstance(FeelingDto, rows),
      total: count,
    };
  }

  async getFeelingsDict() {
    return this.feelingDictRepo.findAll();
  }

  async getBestWorstUserFeelings({
    userId,
    from,
    to,
  }: {
    userId: string;
    from?: Date;
    to?: Date;
  }) {
    let where = `f."userId" = ?`;
    const params: unknown[] = [userId];

    if (from) {
      where += ` AND f."createdAt" >= ?`;
      params.push(from);
    }
    if (to) {
      where += ` AND f."createdAt" <= ?`;
      params.push(to);
    }

    const sql = `
      (
        SELECT
          f."id", f."createdAt", f."feelingId", fd."name", fd."score", 'worst' as type
        FROM "feelings" f
        JOIN "feelings_dict" fd ON f."feelingId" = fd."id"
        WHERE ${where}
        ORDER BY fd."score" ASC
        LIMIT 1
      )
      UNION ALL
      (
        SELECT
          f."id", f."createdAt", f."feelingId", fd."name", fd."score", 'best' as type
        FROM "feelings" f
        JOIN "feelings_dict" fd ON f."feelingId" = fd."id"
        WHERE ${where}
        ORDER BY fd."score" DESC
        LIMIT 1
      )
    `;

    const result = await this.em.execute<RawBestWorstFeeling[]>(sql, [
      ...params,
      ...params,
    ]);

    if (!result || !result.length) return null;

    const bestWorstFeelings = result.reduce(
      (acc, f) => {
        acc[f.type] = plainToInstance(BestWorstFeelingDto, {
          id: f.id,
          feelingId: f.feelingId,
          name: f.name,
          score: f.score,
          date: f.createdAt,
        });
        return acc;
      },
      {} as Record<'worst' | 'best', BestWorstFeelingDto>,
    );

    if (bestWorstFeelings.worst.id === bestWorstFeelings.best.id) return null;
    return bestWorstFeelings;
  }
}

type RawBestWorstFeeling = {
  id: string;
  createdAt: string;
  feelingId: string;
  name: string;
  score: number;
  type: 'worst' | 'best';
};
