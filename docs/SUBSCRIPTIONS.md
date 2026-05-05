# Subscriptions & Paddle

## Overview

Paddle Billing integration for subscription management. Webhooks handled via `SubscribersModule`.

## Product API access (Phase 3)

- **Opt-in guard:** `ActiveSubscriptionGuard` is applied only to product-facing routes (moods, thoughts, emotions, feelings, statistics, dictionaries, `GET /users/:id/entries`, and `POST /notification/push/test`). It queries the **`subscribers` table**: access is granted only when a row exists for the user with **`status` equal to `active` or `trialing`** — **not from JWT role alone**.
- **`SubscribersService.ensureProductAccess(userId)`** centralizes this check; responses use **`403 Forbidden`** when no granting subscription exists.
- **Error body (JSON):** `{ "message": "Active or trialing subscription required", "code": "subscription_inactive" }` — stable **`code`** for clients; see `subscriptionInactiveForbiddenBody()` in `src/modules/subscribers/constants/subscription-product-access.constants.ts`.
- Granting statuses are defined once as **`PRODUCT_ACCESS_GRANT_STATUSES`** (`active`, `trialing`) and reused for webhooks, DB queries, and guards.
- **Excluded from guard** (inactive subscribers still allowed): onboarding (`@Public`), auth (including logout / refresh / password flows), OTP, `GET/PATCH /users/:id` (profile), `GET subscribers/me`, `POST subscribers/manage`, webhook handler, AI onboarding (`@Public`).

## Payment Flow

1. Frontend opens Paddle checkout via `paddle.Checkout.open()`
2. User pays → Paddle fires `subscription.created` webhook
3. Backend correlates the event (see **Webhook correlation** below), then creates or updates the `Subscriber` and sets the user role to `user_premium` when applicable
4. On cancel → user role reverted to `user`

### Paid onboarding (Phase 2)

For checkout started from **onboarding**, the client should pass `activationId` in Paddle **`customData`** (and the locked email in checkout as today). **`POST /api/v1.0/onboarding-activations`** is **idempotent per normalized email**: repeating the request updates `onboardingChoices` on the existing **CREATED** row and returns the **same `activationId`**. Conflicts: registered user with that email (`email_already_exists`), or an activation row that is no longer **CREATED** without a matching user (`activation_not_mutable` — data anomaly / manual fix). After a successful `subscription.created` in `active` or `trialing` status, the backend marks the activation paid/ready, creates the user when needed (`password = null`), attaches the subscriber, and sends the **informational** first-subscription email (no login links or tokens).

The app then obtains a normal session by calling:

`POST /api/v1.0/onboarding-activations/:id/auth-session`

which returns an access token and sets the **httpOnly refresh cookie** (same cookie policy as `auth` login/register).

## Webhook Handling

Endpoint: `POST /api/v1.0/subscribers/webhook` (public, validated by `PaddleWebhookGuard`)

Handled events:
- `subscription.created` → if status is `active` or `trialing`, resolve correlation from `customData`, then create subscriber + upgrade role (onboarding path goes through `OnboardingActivationsService` first)
- `subscription.updated` → sync status
- `subscription.canceled` → downgrade user role

### Webhook correlation (`customData`)

Implemented in `SubscribersService` for **`subscription.created`** only (access-granting statuses):

| `customData` | Behavior |
|--------------|----------|
| `activationId` only | Onboarding paid flow: mark activation, user + subscriber as designed |
| `userId` only | Authenticated checkout: subscriber for that user |
| Both `activationId` and `userId` | Log warning, **skip** (ambiguous — manual reconciliation) |
| Neither | Log warning, **skip** (no user creation by email) |

## Dev Tunnels

Paddle requires a public URL for webhooks. Use ngrok (configured in Docker):
```bash
pnpm dev:up
```
Ngrok tunnel URL is printed in logs. Set it in Paddle Dashboard → Notifications → Webhook URL.

## Environment Variables

```
PADDLE_API_KEY=...
PADDLE_WEBHOOK_SECRET=...
PADDLE_ENVIRONMENT=sandbox|production
```

---

## TODO: Bonus Days Feature

**Goal:** Charge users immediately (no free trial in Paddle) but extend their first billing period by N bonus days as a goodwill gesture. This prevents users from subscribing with empty cards during a free trial.

**Why not use Paddle's built-in trial:**
Paddle's free trial does not charge the card at all — empty cards can pass through. Charging immediately and adding bonus days server-side ensures card validity.

**Implementation plan:**

### 1. Backend — env variable
Add `PADDLE_BONUS_DAYS` to `.env` and Joi validation in `app.module.ts`:
```ts
PADDLE_BONUS_DAYS: Joi.number().integer().min(0).default(0),
```

### 2. Backend — extend next billing date on subscription creation
In `SubscribersService.handleSubscriptionCreated()`, after creating the subscriber, call Paddle API to shift `next_billed_at` by `PADDLE_BONUS_DAYS`:
```ts
const bonusDays = this.configService.get<number>('PADDLE_BONUS_DAYS');
if (bonusDays > 0) {
  const nextBilledAt = new Date(data.nextBilledAt);
  nextBilledAt.setDate(nextBilledAt.getDate() + bonusDays);
  await this.paddle.subscriptions.update(data.id, {
    nextBilledAt: nextBilledAt.toISOString(),
    prorationBillingMode: 'do_not_bill',
  });
}
```

### 3. Backend — public config endpoint
Add `GET /api/v1.0/subscribers/config` (public) returning `{ bonusDays: number }` so the frontend can display accurate information without hardcoding.

### 4. Frontend — fetch bonus days from API
Before rendering the paywall, fetch `/subscribers/config` and use `bonusDays` for the trial display label instead of reading it from Paddle's price preview or hardcoding in the flow config.

### 5. Paddle Dashboard
Remove the trial period from the price — checkout will charge immediately.
