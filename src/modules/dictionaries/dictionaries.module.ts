import { DictionariesController } from './dictionaries.controller';
import { EmotionsModule } from '../emotions/emotions.module';
import { FeelingsModule } from '../feelings/feelings.module';
import { Module } from '@nestjs/common';

@Module({
  imports: [EmotionsModule, FeelingsModule],
  controllers: [DictionariesController],
})
export class DictionariesModule {}
