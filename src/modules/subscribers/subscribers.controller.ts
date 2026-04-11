import {
  Controller,
  Get,
  HttpCode,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';

import { Public, SkipUserThrottle } from 'src/common/decorators';
import { HttpRequest } from 'src/common/interfaces';
import { SubscribersService } from './subscribers.service';
import { ManageSubscriptionResponseDto, SubscriberDto } from './dto';
import { PaddleWebhookGuard } from './guards/paddle-webhook.guard';
import { PaddleWebhookRequest } from './interfaces';

@ApiTags('Subscribers')
@Controller('subscribers')
export class SubscribersController {
  constructor(private readonly subscribersService: SubscribersService) {}

  @Public()
  @SkipUserThrottle()
  @UseGuards(PaddleWebhookGuard)
  @Post('webhook')
  @HttpCode(200)
  async handleWebhook(@Req() req: PaddleWebhookRequest) {
    console.log('req.paddleEvent', JSON.stringify(req.paddleEvent, null, 2));
    await this.subscribersService.processWebhookEvent(req.paddleEvent);
    return { received: true };
  }

  @ApiBearerAuth()
  @ApiOperation({ operationId: 'getMySubscription' })
  @ApiOkResponse({ type: SubscriberDto })
  @Get('me')
  async getMySubscription(@Req() { user }: HttpRequest) {
    return this.subscribersService.getMySubscriber(user.id);
  }

  @ApiBearerAuth()
  @ApiOperation({ operationId: 'manageSubscription' })
  @ApiOkResponse({ type: ManageSubscriptionResponseDto })
  @Post('manage')
  async manage(@Req() { user }: HttpRequest) {
    return this.subscribersService.getManageUrl(user.id);
  }
}
