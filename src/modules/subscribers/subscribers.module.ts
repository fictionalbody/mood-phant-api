import { Module } from '@nestjs/common';
import { MikroOrmModule } from '@mikro-orm/nestjs';

import { Subscriber } from './entities/subscriber.entity';
import { SubscribersController } from './subscribers.controller';
import { SubscribersService } from './subscribers.service';
import { PaddleProvider } from './paddle.provider';
import { UsersModule } from '../users/users.module';

@Module({
  imports: [MikroOrmModule.forFeature([Subscriber]), UsersModule],
  controllers: [SubscribersController],
  providers: [SubscribersService, PaddleProvider],
  exports: [SubscribersService],
})
export class SubscribersModule {}
