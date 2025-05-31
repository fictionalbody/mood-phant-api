import { Feeling, FeelingDict } from './entities';

import { FeelingsController } from './feelings.controller';
import { FeelingsService } from './feelings.service';
import { FeelingsStatisticsController } from './feelings-statistics.controller';
import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';

@Module({
  imports: [SequelizeModule.forFeature([Feeling, FeelingDict])],
  controllers: [FeelingsController, FeelingsStatisticsController],
  providers: [FeelingsService],
  exports: [FeelingsService],
})
export class FeelingsModule {}
