import { EntityManager } from '@mikro-orm/postgresql';
import { getRepositoryToken } from '@mikro-orm/nestjs';
import { Test, TestingModule } from '@nestjs/testing';

import { EmotionDict } from './entities/emotion-dict.entity';
import { Emotion } from './entities/emotion.entity';
import { EmotionsService } from './emotions.service';

describe('EmotionsService', () => {
  let service: EmotionsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EmotionsService,
        { provide: getRepositoryToken(Emotion), useValue: {} },
        { provide: getRepositoryToken(EmotionDict), useValue: {} },
        { provide: EntityManager, useValue: {} },
      ],
    }).compile();

    service = module.get<EmotionsService>(EmotionsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
