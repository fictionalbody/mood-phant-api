# mood-phant-api

NestJS backend API for MoodMint/MoodPhant.

## Stack

- **Framework:** NestJS 11
- **ORM:** MikroORM 6 (PostgreSQL driver, TsMorphMetadataProvider)
- **Database:** PostgreSQL
- **Queue:** BullMQ + Redis
- **Auth:** JWT (Passport), refresh tokens
- **Docs:** Swagger at `/api/docs`

## Commands

```bash
pnpm start:dev         # Dev server (watch mode)
pnpm build             # TypeScript build
pnpm lint              # ESLint fix
pnpm test              # Jest tests
pnpm dev:up            # Docker: start all (API + DB + Redis + ngrok tunnel)
pnpm dev:up:d          # Docker: start all (detached)
pnpm dev:down          # Docker: stop all
pnpm dev:logs          # Docker: follow logs
pnpm migration:create  # Create new MikroORM migration
pnpm migration:up      # Run pending migrations
pnpm migration:down    # Revert last migration
```

## Documentation

- [Subscriptions & Paddle](docs/SUBSCRIPTIONS.md) — payment flow, webhook handling, Paddle SDK setup, dev tunnels

## Project Structure

```
src/
├── modules/           # Feature modules
│   ├── auth/          # JWT, OAuth Google, local auth
│   ├── users/         # User CRUD
│   ├── moods/         # Mood tracking
│   ├── emotions/      # Emotion tracking
│   ├── feelings/      # Feeling tracking
│   ├── thoughts/      # Thought journal
│   ├── subscribers/   # Paddle subscriptions & webhooks
│   ├── dictionaries/  # Static data
│   ├── otp/           # One-time passwords
│   └── notification/  # Email + push
├── common/
│   ├── guards/        # JWT, Roles, Ownership, Throttler
│   ├── decorators/    # @Public, @Roles, @ResourceOwner, @Timezone
│   ├── dto/           # Pagination, DateRange base DTOs
│   ├── constants/     # Enums, config keys
│   └── interfaces/    # AuthUser, HttpRequest
├── common/entities/   # BaseEntity (id, createdAt, updatedAt, deletedAt), BaseDictEntity (id)
├── configs/           # JWT, OAuth, roles config
├── migrations/        # MikroORM migrations
└── seeds/             # Dictionary seed data (EmotionDict, FeelingDict)
```

## Module Pattern

Each module follows:
```
module-name/
├── module-name.module.ts
├── module-name.controller.ts
├── module-name.service.ts
├── entities/          # ORM models
├── dto/               # Request/response validation
├── guards/            # Module-specific guards (optional)
└── interfaces/        # TypeScript types (optional)
```

## Auth & Guards

Global guards (applied to all routes):
- **JwtAuthGuard** — bypass with `@Public()`
- **RolesGuard** — restrict with `@Roles('admin', 'user_premium')`
- **OwnershipGuard** — validate with `@ResourceOwner()`
- **UserThrottlerGuard** — rate limiting

User roles: `admin`, `user`, `user_premium`, `guest`

## API Prefix

All endpoints under `/api/v1.0/`. Swagger docs at `/api/docs`.

## Tool Usage

NEVER use Bash for file reading, editing, or searching. Use the dedicated tools instead:

- Read files: Use Read (not cat, head, tail)
- Edit files: Use Edit (not sed, awk)
- Create files: Use Write (not echo or heredocs)
- Search file contents: Use Grep (not grep, rg)
- Find files: Use Glob (not find, ls)

Reserve Bash exclusively for commands that genuinely need shell execution (git, pnpm, etc.).

## Verification Before Completion

Before marking any task as done:
1. Run `pnpm tsc --noEmit` — must return 0 errors (not just "no new errors")
2. Fix ALL TypeScript errors found, even pre-existing ones in touched files
3. Never skip type errors as "pre-existing and unrelated"

## Database Migration Safety

- Do not run database migration/apply/destructive schema commands without explicit approval for that exact command.
- This includes `pnpm migration:up`, `pnpm migration:down`, `mikro-orm migration:up`, `mikro-orm migration:down`, schema update/drop commands, manual `DROP`/`ALTER` SQL, and editing migration history tables.
- Creating migration files with `pnpm migration:create` is allowed when needed, but applying or reverting them requires separate approval.

## Conventions

- All code, comments, and documentation in English
- DTOs use `class-validator` decorators + `@ApiProperty()` for Swagger
- Controllers extract user from `@Req() { user, timezone }: HttpRequest`
- Services throw NestJS exceptions (`NotFoundException`, `BadRequestException`, etc.)
- Env vars validated at startup via Joi in `ConfigModule`

## MikroORM Conventions

- Entities extend `BaseEntity` (from `src/common/entities`) — provides `id`, `createdAt`, `updatedAt`, `deletedAt`
- Dict entities (no timestamps) extend `BaseDictEntity`
- Services inject `@InjectRepository(X) repo: EntityRepository<X>` and `EntityManager`
- Write changes via Unit of Work: mutate entity properties, then `await em.flush()`
- Bulk deletes: `await em.nativeDelete(Entity, filterQuery)`
- Relations filter by FK value: `repo.findOne({ user: userId })` (MikroORM resolves by PK)
- Complex analytics queries: use `em.getKnex()` for GROUP BY / COUNT; `em.execute(sql, params)` for raw SQL
- Default snake_case naming strategy (user_id, created_at, etc.)
