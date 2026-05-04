import { Feeling, FeelingDict } from './entities';

import { FeelingsController } from './feelings.controller';
import { FeelingsService } from './feelings.service';
import { FeelingsStatisticsController } from './feelings-statistics.controller';
import { Module } from '@nestjs/common';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { SubscribersModule } from '../subscribers/subscribers.module';

@Module({
  imports: [
    MikroOrmModule.forFeature([Feeling, FeelingDict]),
    SubscribersModule,
  ],
  controllers: [FeelingsController, FeelingsStatisticsController],
  providers: [FeelingsService],
  exports: [FeelingsService],
})
export class FeelingsModule {}
