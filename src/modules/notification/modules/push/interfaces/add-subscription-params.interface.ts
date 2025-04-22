import { PushSubscription as WebPushSubscription } from 'web-push';

export interface AddSubscriptionParams {
  subscription: WebPushSubscription;
  userId?: string;
}
