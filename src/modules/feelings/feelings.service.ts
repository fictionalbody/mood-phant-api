import { BadRequestException, Injectable } from '@nestjs/common';
import { DateHelper, QueryHelper } from 'src/common/utils';
import { InjectModel } from '@nestjs/sequelize';
import { Feeling, FeelingDict } from './entities';
import { Op, WhereOptions } from 'sequelize';
import { FeelingFindAllParams } from './interfaces';
import { plainToInstance } from 'class-transformer';
import { FeelingDto } from './dto';

@Injectable()
export class FeelingsService {
  constructor(
    @InjectModel(Feeling) private feelingModel: typeof Feeling,
    @InjectModel(FeelingDict) private feelingDictModel: typeof FeelingDict,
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
}
