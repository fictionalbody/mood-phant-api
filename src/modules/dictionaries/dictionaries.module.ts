import { DictionariesController } from './dictionaries.controller';
import { EmotionsModule } from '../emotions/emotions.module';
import { Module } from '@nestjs/common';

@Module({
  imports: [EmotionsModule],
  controllers: [DictionariesController],
})
export class DictionariesModule {}
