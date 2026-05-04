import { EntityManager } from '@mikro-orm/postgresql';
import { getRepositoryToken } from '@mikro-orm/nestjs';
import { Test, TestingModule } from '@nestjs/testing';

import { Thought } from './entities/thought.entity';
import { ThoughtsService } from './thoughts.service';

describe('ThoughtsService', () => {
  let service: ThoughtsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ThoughtsService,
        { provide: getRepositoryToken(Thought), useValue: {} },
        { provide: EntityManager, useValue: {} },
      ],
    }).compile();

    service = module.get<ThoughtsService>(ThoughtsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
