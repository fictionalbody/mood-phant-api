import { Module } from '@nestjs/common';
import { ThoughtsService } from './thoughts.service';
import { ThoughtsController } from './thoughts.controller';
import { SequelizeModule } from '@nestjs/sequelize';
import { Thought } from './entities/thought.entity';

@Module({
  imports: [SequelizeModule.forFeature([Thought])],
  controllers: [ThoughtsController],
  providers: [ThoughtsService],
})
export class ThoughtsModule {}
