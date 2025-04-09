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
  }: {
    userId: string;
    feelings: string[];
    timezone: string;
  }) {
    if (feelings.length > 3) {
      throw new BadRequestException('Maximum 3 emotions allowed');
    }

    const { dayStart, dayEnd } = DateHelper.getZoneStartAndEndOfDay(
      DateHelper.dayjs(),
      timezone,
    );

    const existingCount = await this.feelingModel.count({
      where: {
        userId,
        createdAt: { [Op.between]: [dayStart, dayEnd] },
      },
    });

    if (existingCount + feelings.length > 3) {
      throw new BadRequestException(
        'You can only have up to 3 emotions per day',
      );
    }

    const payload = feelings.map((feelingId) => ({ userId, feelingId }));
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
    const violationReason = QueryHelper.getDateRangeViolationReason(from, to);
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
