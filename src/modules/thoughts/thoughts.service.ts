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

@Injectable()
export class ThoughtsService {
  constructor(
    @InjectModel(Thought)
    private thoughtModel: typeof Thought,
  ) {}
  async create(thought: ThoughtCreateParams) {
    const { dayStart, dayEnd } = DateHelper.getZoneStartAndEndOfDay(
      thought.createdAt,
      thought.timezone,
    );

    const existThoughts = await this.thoughtModel.count({
      where: {
        userId: thought.userId,
        createdAt: {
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

    const where: WhereOptions<Thought> = { userId };
    if (createdAt) {
      where.createdAt = createdAt;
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
    const existingThought = await this.findById({
      id: updatedData.id,
      userId: updatedData.userId,
    });

    if (!existingThought) {
      throw new NotFoundException('Thought not found');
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
}
