import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { EntityManager } from '@mikro-orm/postgresql';
import { InjectRepository } from '@mikro-orm/nestjs';
import { EntityRepository, wrap } from '@mikro-orm/core';

import { Thought } from './entities/thought.entity';
import { DateHelper, QueryHelper } from 'src/common/utils';
import { plainToInstance } from 'class-transformer';
import { ThoughtDto } from './dto';
import {
  ThoughtCreateParams,
  ThoughtFindAllParams,
  ThoughtUpdParams,
} from './interfaces';

@Injectable()
export class ThoughtsService {
  constructor(
    @InjectRepository(Thought)
    private readonly thoughtRepo: EntityRepository<Thought>,
    private readonly em: EntityManager,
  ) {}

  async create(thought: ThoughtCreateParams) {
    const { dayStart, dayEnd } = DateHelper.getZoneStartAndEndOfDay(
      thought.createdAt,
      thought.timezone,
    );

    const existThoughts = await this.thoughtRepo.count({
      user: thought.userId,
      createdAt: { $gte: dayStart, $lte: dayEnd },
    });

    if (existThoughts > 0) {
      throw new ConflictException(
        'A record has already been created for this date.',
      );
    }

    const entity = this.thoughtRepo.create({
      content: thought.content,
      user: thought.userId,
      createdAt: thought.createdAt,
    });
    await this.em.flush();
    return entity;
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
    const orderBy = QueryHelper.getSorting({ sortBy, sortOrder });
    const createdAt = QueryHelper.getDateRange(from, to);

    const where: Record<string, unknown> = { user: userId };
    if (createdAt) {
      where['createdAt'] = createdAt;
    }

    const [rows, count] = await this.thoughtRepo.findAndCount(where, {
      limit,
      offset,
      orderBy,
    });

    return {
      thoughts: plainToInstance(ThoughtDto, rows),
      total: count,
    };
  }

  async update(updatedData: ThoughtUpdParams) {
    const existingThought = await this.findById({
      id: updatedData.id,
      userId: updatedData.userId,
    });

    wrap(existingThought).assign({ content: updatedData.content });
    await this.em.flush();
    return existingThought;
  }

  async findById({ id, userId }: { id: string; userId: string }) {
    const thought = await this.thoughtRepo.findOne({ id, user: userId });

    if (!thought) {
      throw new NotFoundException('Thought not found');
    }

    return thought;
  }
}
