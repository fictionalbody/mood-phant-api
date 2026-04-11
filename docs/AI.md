# AI Integration

Provider-agnostic AI service for generating personalized onboarding feedback.

## Architecture

The AI layer is built around a provider interface so the underlying model can be swapped without touching any other code.

```
Frontend (React)
  └── useOnboardingFeedbackMutation → POST /api/v1.0/ai/onboarding-feedback
        ↓
Backend (NestJS)
  └── AiController (@Public + @Throttle({ ai: { ttl: 60_000, limit: 5 } }))
        └── AiService.generateOnboardingFeedback()
              └── IAiProvider  ← interface (Symbol token: AI_PROVIDER)
                    └── GeminiProvider (@google/generative-ai)
                          └── Google Gemini API
```

**Key abstractions:**

| Symbol | File | Purpose |
|---|---|---|
| `AI_PROVIDER` | `interfaces/ai-provider.interface.ts` | DI token for the active provider |
| `IAiProvider` | `interfaces/ai-provider.interface.ts` | `generate(prompt, systemPrompt?): Promise<string>` |

**Provider swap = change one line in `AiModule`** — zero other changes required.

## Swapping the Provider

Open `src/modules/ai/ai.module.ts` and change `useClass`:

```typescript
// before
{ provide: AI_PROVIDER, useClass: GeminiProvider }

// after (example: switch to a custom OpenAI provider)
{ provide: AI_PROVIDER, useClass: OpenAiProvider }
```

No other files need to change.

## Endpoint

### POST /api/v1.0/ai/onboarding-feedback

- **Auth:** Public — no JWT required (onboarding is pre-auth)
- **Rate limit:** 5 requests per 60 s per IP (named throttler `ai`)

**Request body:**
```json
{
  "answers": {
    "goal": "reduce_stress",
    "tiredness": ["strongly_agree", "agree"]
  }
}
```

`answers` constraints (prompt-injection guard):
- Values must be `string` or `string[]`
- Each string value max **200 characters**
- Max **20 keys** (one per onboarding step)

**Response (200):**
```json
{
  "title": "Reclaiming your energy step by step",
  "description": "Feeling drained and overwhelmed is exhausting on its own. You have taken the first step toward understanding your patterns — that awareness is more powerful than it might feel right now."
}
```

**Fallback response** (AI error / parse failure):
```json
{ "title": "", "description": "" }
```

The endpoint **never throws** — the backend catches all AI errors and returns the empty fallback.

## Fallback Strategy

Double fallback — the UI always renders something:

1. **Backend:** `AiService` catches all errors and returns `{ title: '', description: '' }` — never propagates exceptions to the caller.
2. **Frontend:** `OnboardingAiFeedback` falls back to static content (`staticTitle` / `staticDescription`) when `data?.title` or `data?.description` is empty.

## Environment Variables

| Variable | Required | Default | Description |
|---|---|---|---|
| `GEMINI_API_KEY` | Yes | — | API key from [Google AI Studio](https://aistudio.google.com) |
| `GEMINI_MODEL` | No | `gemini-2.5-flash` | Gemini model name (e.g. `gemini-1.5-pro`) |

## Adding a New AI Provider

1. Install the provider SDK:
   ```bash
   pnpm add <sdk-package>
   ```

2. Create `src/modules/ai/providers/<name>.provider.ts` implementing `IAiProvider`:
   ```typescript
   import { Injectable } from '@nestjs/common';
   import { IAiProvider } from '../interfaces/ai-provider.interface';

   @Injectable()
   export class GroqProvider implements IAiProvider {
     async generate(prompt: string, systemPrompt?: string): Promise<string> {
       // call Groq SDK here
     }
   }
   ```

3. In `src/modules/ai/ai.module.ts`, change one line:
   ```typescript
   { provide: AI_PROVIDER, useClass: GroqProvider } // ← only change needed
   ```

4. Add any required env vars and Joi validation in `src/app.module.ts` inside `ConfigModule.forRoot`.

## Frontend Flow

1. User reaches a `type: "feedback"` step.
2. `OnboardingAiFeedback` mounts and fires `mutate({ answers })` once.
3. While `isPending`, the description area shows an Ant Design `<Skeleton>`.
4. On success, AI title/description replace the static fallback.
5. On error (network, AI failure, rate limit), static content remains — user is never blocked.

