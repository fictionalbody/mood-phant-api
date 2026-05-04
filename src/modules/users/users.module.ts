import { forwardRef, Module } from '@nestjs/common';
import { UsersService } from './users.service';
import { UsersController } from './users.controller';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { User } from './entities/user.entity';
import { MoodsModule } from '../moods/moods.module';
import { SubscribersModule } from '../subscribers/subscribers.module';

@Module({
  imports: [
    MikroOrmModule.forFeature([User]),
    forwardRef(() => MoodsModule),
    forwardRef(() => SubscribersModule),
  ],
  controllers: [UsersController],
  providers: [UsersService],
  exports: [UsersService],
})
export class UsersModule {}
