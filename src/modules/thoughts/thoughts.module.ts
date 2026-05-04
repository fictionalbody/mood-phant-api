import { Module } from '@nestjs/common';
import { ThoughtsService } from './thoughts.service';
import { ThoughtsController } from './thoughts.controller';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { Thought } from './entities/thought.entity';
import { SubscribersModule } from '../subscribers/subscribers.module';

@Module({
  imports: [MikroOrmModule.forFeature([Thought]), SubscribersModule],
  controllers: [ThoughtsController],
  providers: [ThoughtsService],
})
export class ThoughtsModule {}
