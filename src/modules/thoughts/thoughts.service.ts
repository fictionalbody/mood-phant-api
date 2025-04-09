import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DateHelper, QueryHelper } from 'src/common/utils';
import { WhereOptions } from 'sequelize';
import { Thought } from './entities/thought.entity';
import { InjectModel } from '@nestjs/sequelize';
import { plainToInstance } from 'class-transformer';
import { ThoughtDto } from './dto';
import {
  ThoughtCreateParams,
  ThoughtFindAllParams,
  ThoughtUpdParams,
} from './interfaces';
import { Op } from 'sequelize';

const MAX_PAST_DAYS_FOR_APPEARED_AT = 7;
@Injectable()
export class ThoughtsService {
  constructor(
    @InjectModel(Thought)
    private thoughtModel: typeof Thought,
  ) {}
  async create(thought: ThoughtCreateParams) {
    const today = DateHelper.getZoneDate(
      DateHelper.dayjs(),
      thought.timezone,
    ).startOf('day');
    const minDate = today
      .clone()
      .subtract(MAX_PAST_DAYS_FOR_APPEARED_AT, 'day');

    const violationReason = DateHelper.getDateRangeViolationReason({
      date: thought.appearedAt,
      minDate,
      maxDate: today,
    });

    if (violationReason) {
      throw new BadRequestException(violationReason);
    }

    const { dayStart, dayEnd } = DateHelper.getZoneStartAndEndOfDay(
      thought.appearedAt,
      thought.timezone,
    );

    const existThoughts = await this.thoughtModel.count({
      where: {
        userId: thought.userId,
        appearedAt: {
          [Op.between]: [dayStart, dayEnd],
        },
      },
    });

    if (existThoughts > 0) {
      throw new ConflictException(
        'A record has already been created for this date.',
      );
    }

    return this.thoughtModel.create(thought);
  }
  async findAllUserThoughts({
    userId,
    page = 1,
    pageSize = 10,
    sortBy = 'createdAt',
    sortOrder = 'DESC',
    from,
    to,
  }: ThoughtFindAllParams) {
    const violationReason = QueryHelper.getDateRangeViolationReason(from, to);
    if (violationReason) {
      throw new BadRequestException(violationReason);
    }

    const { limit, offset } = QueryHelper.getPagination(page, pageSize);
    const order = QueryHelper.getSorting({ sortBy, sortOrder });
    const appearedAt = QueryHelper.getDateRange(from, to);

    const where: WhereOptions<Thought> = { userId };
    if (appearedAt) {
      where.appearedAt = appearedAt;
    }

    const { count, rows } = await this.thoughtModel.findAndCountAll({
      where,
      limit,
      offset,
      order,
    });

    return {
      thoughts: plainToInstance(
        ThoughtDto,
        rows.map((row) => row.toJSON()),
      ),
      total: count,
    };
  }

  async update(updatedData: ThoughtUpdParams) {
    const { appearedAt } = updatedData;

    const existingThought = await this.findById({
      id: updatedData.id,
      userId: updatedData.userId,
    });

    if (!existingThought) {
      throw new NotFoundException('Thought not found');
    }

    let otherThought = null;

    if (appearedAt) {
      const today = DateHelper.getZoneDate(
        new Date(),
        updatedData.timezone,
      ).startOf('day');
      const minDate = today
        .clone()
        .subtract(MAX_PAST_DAYS_FOR_APPEARED_AT, 'day');

      const violationReason = DateHelper.getDateRangeViolationReason({
        date: appearedAt,
        minDate,
        maxDate: today,
      });

      if (violationReason) {
        throw new BadRequestException(violationReason);
      }

      const { dayStart, dayEnd } = DateHelper.getZoneStartAndEndOfDay(
        appearedAt,
        updatedData.timezone,
      );

      otherThought = await this.thoughtModel.findOne({
        where: {
          userId: updatedData.userId,
          appearedAt: {
            [Op.between]: [dayStart, dayEnd],
          },
          id: {
            [Op.ne]: updatedData.id,
          },
        },
      });
    }

    if (otherThought) {
      throw new ConflictException(
        'A record has already been created for this date.',
      );
    }

    Object.assign(existingThought, updatedData);
    return existingThought.save();
  }

  async findById({ id, userId }: { id: string; userId: string }) {
    const thought = await this.thoughtModel.findOne({
      where: {
        id,
        userId,
      },
    });

    if (!thought) {
      throw new NotFoundException('Thought not found');
    }

    return thought;
  }

  // findOne(id: number) {
  //   return `This action returns a #${id} thought`;
  // }
  // remove(id: number) {
  //   return `This action removes a #${id} thought`;
  // }
}
