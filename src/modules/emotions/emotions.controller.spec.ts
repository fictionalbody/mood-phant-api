import { Test, TestingModule } from '@nestjs/testing';

import { ActiveSubscriptionGuard } from '../subscribers/guards/active-subscription.guard';
import { EmotionsController } from './emotions.controller';
import { EmotionsService } from './emotions.service';

describe('EmotionsController', () => {
  let controller: EmotionsController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [EmotionsController],
      providers: [{ provide: EmotionsService, useValue: {} }],
    })
      .overrideGuard(ActiveSubscriptionGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get<EmotionsController>(EmotionsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
