import { forwardRef, Module } from '@nestjs/common';
import { MoodsService } from './moods.service';
import { MoodsController } from './moods.controller';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { Mood } from './entities/mood.entity';
import { UsersModule } from '../users/users.module';
import { SubscribersModule } from '../subscribers/subscribers.module';

@Module({
  imports: [
    MikroOrmModule.forFeature([Mood]),
    forwardRef(() => UsersModule),
    forwardRef(() => SubscribersModule),
  ],
  controllers: [MoodsController],
  providers: [MoodsService],
  exports: [MoodsService],
})
export class MoodsModule {}
