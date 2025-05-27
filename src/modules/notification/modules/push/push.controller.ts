import { Body, Controller, Post, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { Public, Roles, SkipUserThrottle } from 'src/common/decorators';
import { PushService } from './push.service';
import { PushSubscriptionDto } from './dto';
import { ROLES } from 'src/configs';

@Controller('notification/push')
export class PushController {
  constructor(private readonly pushService: PushService) {}

  @SkipUserThrottle()
  @Public()
  @ApiOperation({ operationId: 'pushSubscribe' })
  @Post('subscribe')
  async subscribe(@Body() subscription: PushSubscriptionDto) {
    await this.pushService.addSubscription({ subscription });
    return { success: true };
  }

  @ApiBearerAuth()
  @Roles(ROLES.ADMIN)
  @Post('test')
  async testPush() {
    await this.pushService.sendDailyNotificationsAt10UTC();
    return { success: true, message: 'Daily notifications test triggered' };
  }
}
