import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { DateHelper, QueryHelper } from 'src/common/utils';
import { InjectModel } from '@nestjs/sequelize';
import { Feeling, FeelingDict } from './entities';
import { Op, WhereOptions, QueryTypes } from 'sequelize';
import { FeelingFindAllParams } from './interfaces';
import { plainToInstance } from 'class-transformer';
import { BestWorstFeelingDto, FeelingDto } from './dto';
import { Sequelize } from 'sequelize-typescript';

@Injectable()
export class FeelingsService {
  constructor(
    @InjectModel(Feeling) private feelingModel: typeof Feeling,
    @InjectModel(FeelingDict) private feelingDictModel: typeof FeelingDict,
    private sequelize: Sequelize,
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

    const existing = await this.feelingModel.findAll({
      where: {
        userId,
        feelingId: { [Op.in]: Array.from(uniqueFeelingsSet) },
        createdAt: { [Op.between]: [dayStart, dayEnd] },
      },
      attributes: ['feelingId'],
      raw: true,
    });

    for (const e of existing) {
      uniqueFeelingsSet.delete(e.feelingId);
    }

    if (uniqueFeelingsSet.size === 0) {
      throw new BadRequestException('All feelings already exist for today');
    }

    const payload = Array.from(uniqueFeelingsSet).map((feelingId) => ({
      userId,
      feelingId,
      createdAt,
    }));
    return this.feelingModel.bulkCreate(payload);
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

    await this.feelingModel.destroy({
      where: {
        userId,
        createdAt: { [Op.between]: [dayStart, dayEnd] },
      },
    });

    if (uniqueFeelings.length === 0) {
      return [];
    }

    const payload = uniqueFeelings.map((feelingId) => ({
      userId,
      feelingId,
      createdAt,
    }));
    return this.feelingModel.bulkCreate(payload);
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
    const order = QueryHelper.getSorting({ sortBy, sortOrder });
    const createdAt = QueryHelper.getDateRange(from, to);

    const where: WhereOptions<Feeling> = { userId };
    if (createdAt) {
      where.createdAt = createdAt;
    }

    const { count, rows } = await this.feelingModel.findAndCountAll({
      where,
      limit,
      offset,
      order,
      include: [FeelingDict],
    });

    return {
      feelings: plainToInstance(
        FeelingDto,
        rows.map((row) => row.toJSON()),
      ),
      total: count,
    };
  }

  async getFeelingsDict() {
    return this.feelingDictModel.findAll();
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
    let where = `f."userId" = :userId`;
    const replacements: any = { userId };

    if (from) {
      where += ` AND f."createdAt" >= :from`;
      replacements.from = from;
    }
    if (to) {
      where += ` AND f."createdAt" <= :to`;
      replacements.to = to;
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
    const result = await this.sequelize.query<RawBestWorstFeeling>(sql, {
      replacements,
      type: QueryTypes.SELECT,
    });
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
