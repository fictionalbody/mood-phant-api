import { Test, TestingModule } from '@nestjs/testing';

import { ActiveSubscriptionGuard } from '../subscribers/guards/active-subscription.guard';
import { DictionariesController } from './dictionaries.controller';
import { EmotionsService } from '../emotions/emotions.service';
import { FeelingsService } from '../feelings/feelings.service';

describe('DictionariesController', () => {
  let controller: DictionariesController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [DictionariesController],
      providers: [
        { provide: EmotionsService, useValue: {} },
        { provide: FeelingsService, useValue: {} },
      ],
    })
      .overrideGuard(ActiveSubscriptionGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get<DictionariesController>(DictionariesController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
