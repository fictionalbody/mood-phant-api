import { Test, TestingModule } from '@nestjs/testing';
import { FeelingsController } from './feelings.controller';
import { FeelingsService } from './feelings.service';

describe('FeelingsController', () => {
  let controller: FeelingsController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [FeelingsController],
      providers: [FeelingsService],
    }).compile();

    controller = module.get<FeelingsController>(FeelingsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
