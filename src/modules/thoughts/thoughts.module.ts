import { Module } from '@nestjs/common';
import { ThoughtsService } from './thoughts.service';
import { ThoughtsController } from './thoughts.controller';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { Thought } from './entities/thought.entity';

@Module({
  imports: [MikroOrmModule.forFeature([Thought])],
  controllers: [ThoughtsController],
  providers: [ThoughtsService],
})
export class ThoughtsModule {}
