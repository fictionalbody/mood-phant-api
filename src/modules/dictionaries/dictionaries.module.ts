import { DictionariesController } from './dictionaries.controller';
import { EmotionsModule } from '../emotions/emotions.module';
import { FeelingsModule } from '../feelings/feelings.module';
import { Module } from '@nestjs/common';
import { SubscribersModule } from '../subscribers/subscribers.module';

@Module({
  imports: [EmotionsModule, FeelingsModule, SubscribersModule],
  controllers: [DictionariesController],
})
export class DictionariesModule {}
