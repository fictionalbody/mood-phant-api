import { EmailService } from './email.service';
import { Module } from '@nestjs/common';
import { PushModule } from './modules/push/push.module';

@Module({
  imports: [PushModule],
  providers: [EmailService],
  controllers: [],
  exports: [EmailService],
})
export class NotificationModule {}
