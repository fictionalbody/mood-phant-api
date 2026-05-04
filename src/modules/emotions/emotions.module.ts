import { Emotion } from './entities/emotion.entity';
import { EmotionDict } from './entities/emotion-dict.entity';
import { EmotionStatisticsController } from './emotions-statistics.controller';
import { EmotionsController } from './emotions.controller';
import { EmotionsService } from './emotions.service';
import { Module } from '@nestjs/common';
import { MikroOrmModule } from '@mikro-orm/nestjs';

import { SubscribersModule } from '../subscribers/subscribers.module';

@Module({
  imports: [
    MikroOrmModule.forFeature([Emotion, EmotionDict]),
    SubscribersModule,
  ],
  controllers: [EmotionsController, EmotionStatisticsController],
  providers: [EmotionsService],
  exports: [EmotionsService],
})
export class EmotionsModule {}
