import { EntityManager } from '@mikro-orm/postgresql';
import { getRepositoryToken } from '@mikro-orm/nestjs';
import { Test, TestingModule } from '@nestjs/testing';

import { Feeling } from './entities/feeling.entity';
import { FeelingDict } from './entities/feelings-dict.entity';
import { FeelingsService } from './feelings.service';

describe('FeelingsService', () => {
  let service: FeelingsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FeelingsService,
        { provide: getRepositoryToken(Feeling), useValue: {} },
        { provide: getRepositoryToken(FeelingDict), useValue: {} },
        { provide: EntityManager, useValue: {} },
      ],
    }).compile();

    service = module.get<FeelingsService>(FeelingsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
