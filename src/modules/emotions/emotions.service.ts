import { BadRequestException, Injectable } from '@nestjs/common';
import { DateHelper, QueryHelper } from 'src/common/utils';
import { WhereOptions } from 'sequelize';
import { Emotion } from './entities/emotion.entity';
import { InjectModel } from '@nestjs/sequelize';
import { EmotionDict } from './entities/emotion-dict.entity';
import { plainToInstance } from 'class-transformer';
import { Op } from 'sequelize';
import { EmotionDto } from './dto/emotion.dto';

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
  }: {
    userId: string;
    emotions: string[];
    timezone: string;
  }) {
    if (emotions.length > 3) {
      throw new BadRequestException('Maximum 3 emotions allowed');
    }

    const { dayStart, dayEnd } = DateHelper.getZoneStartAndEndOfDay(
      new Date(),
      timezone,
    );

    const existingCount = await this.emotionModel.count({
      where: {
        userId,
        createdAt: { [Op.between]: [dayStart, dayEnd] },
      },
    });

    if (existingCount + emotions.length > 3) {
      throw new BadRequestException(
        'You can only have up to 3 emotions per day',
      );
    }

    const payload = emotions.map((emotionId) => ({ userId, emotionId }));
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
  }: {
    userId: string;
    page?: number;
    pageSize?: number;
    sortBy?: string;
    sortOrder?: 'ASC' | 'DESC';
    from?: Date;
    to?: Date;
  }) {
    const violationReason = QueryHelper.getDateRangeViolationReason(from, to);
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
}

// create(createEmotionDto: CreateEmotionDto) {
//   return 'This action adds a new emotion';
// }

// findOne(id: number) {
//   return `This action returns a #${id} emotion`;
// }

// update(id: number, updateEmotionDto: UpdateEmotionDto) {
//   return `This action updates a #${id} emotion`;
// }

// remove(id: number) {
//   return `This action removes a #${id} emotion`;
// }
// }
