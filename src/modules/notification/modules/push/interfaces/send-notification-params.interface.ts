import { PushSubscription } from '../entities/push-subscription.entity';

export interface SendNotificationParams {
  subscription: PushSubscription;
  payload: Record<string, string>;
}
