/**
 * Product API access rules for Paddle-backed subscriptions (Phase 3).
 * Keeps webhook logic, guards, and DB queries aligned on one status allow-list.
 */

/** Paddle `subscription.status` values that permit protected product endpoints. */
export const PRODUCT_ACCESS_GRANT_STATUSES = ['active', 'trialing'] as const;

export type ProductAccessGrantStatus =
  (typeof PRODUCT_ACCESS_GRANT_STATUSES)[number];

export function isProductAccessGrantStatus(
  status: string,
): status is ProductAccessGrantStatus {
  return (PRODUCT_ACCESS_GRANT_STATUSES as readonly string[]).includes(status);
}

/** Stable machine-readable code for ForbiddenException bodies (see ensureProductAccess). */
export const SUBSCRIPTION_INACTIVE_ERROR_CODE =
  'subscription_inactive' as const;

/** JSON body shape returned with HTTP 403 when product access is denied. */
export type SubscriptionInactiveErrorBody = Readonly<{
  message: string;
  code: typeof SUBSCRIPTION_INACTIVE_ERROR_CODE;
}>;

const SUBSCRIPTION_INACTIVE_DEFAULT_MESSAGE =
  'Active or trialing subscription required' as const;

export function subscriptionInactiveForbiddenBody(): SubscriptionInactiveErrorBody {
  return Object.freeze({
    message: SUBSCRIPTION_INACTIVE_DEFAULT_MESSAGE,
    code: SUBSCRIPTION_INACTIVE_ERROR_CODE,
  });
}
