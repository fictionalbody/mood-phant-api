import { BadRequestException, Injectable } from '@nestjs/common';
import { DateHelper, QueryHelper } from 'src/common/utils';
import { WhereOptions } from 'sequelize';
import { Emotion } from './entities/emotion.entity';
import { InjectModel } from '@nestjs/sequelize';
import { EmotionDict } from './entities/emotion-dict.entity';
import { plainToInstance } from 'class-transformer';
import { Op } from 'sequelize';
import { EmotionDto } from './dto/emotion.dto';
import { EmotionFindAllParams } from './interfaces';
import { FrequentEmotionDto } from './dto';

@Injectable()
export class EmotionsService {
  constructor(
    @InjectModel(Emotion) private emotionModel: typeof Emotion,
    @InjectModel(EmotionDict) private emotionDictModel: typeof EmotionDict,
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
    const existing = await this.emotionModel.findAll({
      where: {
        userId,
        emotionId: { [Op.in]: Array.from(uniqueEmotionsSet) },
        createdAt: { [Op.between]: [dayStart, dayEnd] },
      },
      attributes: ['emotionId'],
      raw: true,
    });

    for (const e of existing) {
      uniqueEmotionsSet.delete(e.emotionId);
    }

    if (uniqueEmotionsSet.size === 0) {
      throw new BadRequestException('All emotions already exist for today');
    }

    const payload = Array.from(uniqueEmotionsSet).map((emotionId) => ({
      userId,
      emotionId,
      createdAt,
    }));
    return this.emotionModel.bulkCreate(payload);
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

    await this.emotionModel.destroy({
      where: {
        userId,
        createdAt: { [Op.between]: [dayStart, dayEnd] },
      },
    });

    if (uniqueEmotions.length === 0) {
      return [];
    }

    const payload = uniqueEmotions.map((emotionId) => ({
      userId,
      emotionId,
      createdAt,
    }));
    return this.emotionModel.bulkCreate(payload);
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
    const order = QueryHelper.getSorting({ sortBy, sortOrder });
    const createdAt = QueryHelper.getDateRange(from, to);

    const where: WhereOptions<Emotion> = { userId };
    if (createdAt) {
      where.createdAt = createdAt;
    }

    const { count, rows } = await this.emotionModel.findAndCountAll({
      where,
      limit,
      offset,
      order,
      include: [EmotionDict],
    });

    return {
      emotions: plainToInstance(
        EmotionDto,
        rows.map((row) => row.toJSON()),
      ),
      total: count,
    };
  }
  async getEmotionsDict() {
    return this.emotionDictModel.findAll();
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
    if (!this.emotionModel.sequelize) {
      throw new Error('Sequelize instance not found on emotionModel!');
    }
    const createdAt = QueryHelper.getDateRange(from, to);
    const results = await this.emotionModel.findAll({
      where: { userId, ...(createdAt ? { createdAt } : {}) },
      attributes: [
        'emotionId',
        [this.emotionModel.sequelize.fn('COUNT', 'emotionId'), 'count'],
      ],
      group: ['emotionId', 'emotion_dict.id'],
      order: [[this.emotionModel.sequelize.literal('count'), 'DESC']],
      limit,
      include: [
        {
          model: this.emotionDictModel,
          required: true,
        },
      ],
      raw: true,
      nest: true,
    });
    const dtos = results.map((row: any) => ({
      emotionId: row.emotionId,
      name: row.emotion_dict.name,
      count: Number(row.count),
    }));

    return plainToInstance(FrequentEmotionDto, dtos);
  }
}
