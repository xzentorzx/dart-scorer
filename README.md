# Dart Scorer MVP

Production-minded social darts scorer scaffold with Next.js App Router, Prisma/PostgreSQL, Auth.js credentials auth, and a pure TypeScript scoring engine.

## Stack

- Next.js 16 (App Router, Server Components, Server Actions)
- TypeScript
- Tailwind CSS v4
- shadcn/ui (Radix Nova preset)
- Prisma + PostgreSQL
- next-auth + Prisma adapter
- Zod validation
- Vitest unit tests

## Implemented MVP scope

- Authentication: sign-up, sign-in, sign-out, protected app routes
- Profiles: display name, handle, bio, stats summary, recent games
- Friends: search users, send/accept/decline friend requests, friends list
- Inbox: unified friend requests + game invites with accept/decline
- Game creation: mode selection, friends-only invites, player order, standard presets
- Live scoring: dart-by-dart entry, up to 3 darts/turn, undo last dart (UI), undo last turn (server), bust/finish feedback
- History: completed matches and summary pages

## Game modes

### Fully implemented

- X01
  - Start scores: 101, 201, 301, 501, 701, 901, 1001
  - Out rules: single-out, double-out
  - Bust rule: score reverts to start-of-turn and turn ends immediately
  - First-class presets in UI:
    - 301 Single Out
    - 301 Double Out
    - 501 Single Out
    - 501 Double Out
- Cricket
  - Standard
  - No-Score
  - Cut-Throat (included)
- Around the Clock
  - 1 through 20 progression
  - Optional bull finish

### Catalog cards (coming soon)

- Shanghai
- Halve-It
- Killer
- Baseball
- Sudden Death
- Football
- English Cricket
- Chase the Dragon
- 180 Around the Clock
- Snooker
- 51 by 5s

## Honest stats policy

This MVP does not claim literal target-aim accuracy because intended targets are not captured.

Reported measurable stats:

- games played
- wins / losses / win rate
- 3-dart average
- first-9 average
- doubles hit %
- triples hit %
- bull hit %
- checkout %
- highest finish
- 180 count
- cricket marks per round
- recent match history

## Local setup

1. Install deps

```bash
pnpm install
```

2. Copy env vars

```bash
cp .env.example .env
```

3. Start PostgreSQL + Redis in Docker

```bash
pnpm db:docker:up
```

4. Run migrations (preferred) or push schema during local prototyping

```bash
pnpm db:migrate
# fallback
pnpm db:push
```

5. Generate Prisma client

```bash
pnpm db:generate
```

6. Seed demo data

```bash
pnpm db:seed
```

7. Start app

```bash
pnpm dev
```

### One-shot DB bootstrap

Starts Docker Postgres + Redis, runs migrations, then seed:

```bash
pnpm db:docker:bootstrap
```

### Docker infrastructure utility commands

```bash
pnpm db:docker:up
pnpm db:docker:down
pnpm db:docker:reset
pnpm db:docker:bootstrap
```

## Demo credentials

All use password `Passw0rd!`:

- `alex@darts.local` (`@alex180`)
- `jamie@darts.local` (`@jamie19`)
- `sam@darts.local` (`@sam_bull`)
- `taylor@darts.local` (`@taydouble`)

Seed includes:

- 2 users already friends
- 1 pending friend request
- 1 pending game invite
- 1 completed X01 match
- 1 completed Cricket match

## Commands

```bash
pnpm dev
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

## Deployment

- Vercel deployment runbook: [`DEPLOY_VERCEL.md`](./DEPLOY_VERCEL.md)

## Architecture notes

- Darts engine isolated in `src/lib/darts/*` (pure TypeScript)
- Mode logic isolated per file:
  - `modes/x01.ts`
  - `modes/cricket.ts`
  - `modes/around-the-clock.ts`
- Server mutations in `src/features/*/actions.ts`
- Multi-step consistency uses Prisma transactions for:
  - accepting friend requests
  - accepting game invites
  - posting turns
  - undoing turns

## Trade-offs

- Preset radio cards are present in create-game flow, but currently informational only (settings still controlled by selectors). Next pass: wire one-tap preset buttons.
- Real-time multi-device sync is out of scope for this MVP scaffold.
- Stats are computed from persisted throws/turns without precomputed cache tables for simplicity and correctness.
