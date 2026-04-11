# Subscriptions & Paddle

## Overview

Paddle Billing integration for subscription management. Webhooks handled via `SubscribersModule`.

## Payment Flow

1. Frontend opens Paddle checkout via `paddle.Checkout.open()`
2. User pays → Paddle fires `subscription.created` webhook
3. Backend creates `Subscriber` record and upgrades user role to `user_premium`
4. On cancel → user role reverted to `user`

## Webhook Handling

Endpoint: `POST /api/v1.0/subscribers/webhook` (public, validated by `PaddleWebhookGuard`)

Handled events:
- `subscription.created` → create subscriber + upgrade user role
- `subscription.updated` → sync status
- `subscription.canceled` → downgrade user role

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
