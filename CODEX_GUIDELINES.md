# Codex implementation guidelines

## 1. Execution style

When working on this repo:

1. read `AGENTS.md`
2. read `PRODUCT_SCOPE.md`
3. inspect the current project structure
4. make a short implementation plan
5. execute the plan without asking the user unnecessary questions
6. leave the repo in a runnable state

## 2. Bootstrap expectations

Start from current official tooling rather than older templates.

Preferred baseline:

- Next.js App Router
- TypeScript
- Tailwind CSS
- shadcn/ui
- Prisma
- PostgreSQL
- a current official auth solution
- pnpm

Also provide:

- `.env.example`
- `README.md`
- local database instructions
- demo seed data

## 3. Suggested project structure

Use a structure close to this:

```txt
src/
  app/
    (marketing)/
    (auth)/
    (app)/
      dashboard/
      friends/
      inbox/
      profile/[handle]/
      games/
        new/
        [gameId]/
        [gameId]/summary/
  components/
    ui/
    layout/
    friends/
    inbox/
    profile/
    games/
    scoring/
  features/
    auth/
    friends/
    inbox/
    profiles/
    games/
    stats/
  lib/
    db/
    auth/
    validations/
    utils/
    darts/
      engine/
      modes/
      stats/
  server/
    actions/
  tests/
```

This is guidance, not dogma. Keep domain code easy to find.

## 4. UI guidelines

### General

- Prefer shadcn/ui primitives and compose from them.
- Avoid over-designing the initial scaffold.
- Use a clean, dark-friendly scoreboard aesthetic.
- Keep data-dense views readable on small screens.

### Live scoring screen

This is the most important screen.

It should include:

- current player
- player order / scoreboard
- remaining score or mode progress
- current turn preview with up to 3 darts
- large throw entry controls
- undo actions
- bust / finish status
- match progress (leg, set, round, or equivalent)

### Throw entry controls

Use a touch-friendly layout.

Recommended controls:

- value buttons for `0`, `1..20`, `25`
- multiplier toggle for `S`, `D`, `T`
- guardrails for invalid combinations like triple bull
- quick actions for common throws if helpful, but not required

## 5. Domain and persistence guidelines

### Users and social graph

Use a normalized model for:

- profiles
- friend requests
- friendships
- inbox or notification items
- game invites

Prevent:

- duplicate pending requests
- self-requests
- inviting non-friends to private games
- accepting an invite twice

### Games

Separate game metadata from per-player state.

Suggested concepts:

- `Game`
- `GameParticipant`
- `Leg`
- `Turn`
- `DartThrow`

Store enough history to replay or audit a match later.

### Stats

Use cached aggregates where useful, but keep raw turns/throws as the source of truth.

Do not over-cache early.

## 6. Scoring-engine guidelines

Design a mode interface like:

- validate throw
- apply throw
- finalize turn
- detect win
- derive scoreboard state
- derive stats

Keep mode-specific logic in separate files, for example:

- `x01.ts`
- `cricket.ts`
- `around-the-clock.ts`

Avoid baking rules directly into React event handlers.

### X01 specifics

Support:

- variable starting score
- required quick-start presets for:
  - `301 Single Out`
  - `301 Double Out`
  - `501 Single Out`
  - `501 Double Out`
- single-out and double-out support
- optional double-in later if easy
- bust reset to start-of-turn
- early turn end on valid checkout
- legs now, sets later if architecture allows

### Cricket specifics

Support:

- Standard Cricket
- No-Score Cricket
- Cut-Throat only if time allows cleanly

Represent marks explicitly so the UI can show closure status.

### Around the Clock specifics

Support:

- progress from `1` to `20`
- optional bull finish
- first to complete wins

## 7. Stats guidelines

### Good v1 stats

Use stats that can be derived from recorded throws:

- total darts thrown
- total points scored
- 3-dart average
- first-9 average
- checkout attempts
- checkout success rate
- doubles hit / attempts
- triples hit / attempts
- bulls hit / attempts
- high finish
- 180 count
- cricket marks per round

### Avoid misleading stats

Do not invent:

- aim accuracy
- “consistency” scores with no definition
- target-hit stats when the intended target was never captured

## 8. Validation and permissions

Validate on both client and server where useful, but the server is final.

Every mutation should verify:

- authenticated user
- resource ownership or participant access
- invite / friendship relationship
- valid game state transition

Examples:

- only participants can view a live private game
- only invited users can accept their invite
- only friends can be invited
- only the active game flow can accept new turns

## 9. Testing strategy

### Unit tests

Prioritize the darts engine.

Cover:

- throw validation
- busts
- exact checkout
- invalid checkout
- Cricket closure and scoring
- Around the Clock progression
- undo

### Integration tests

Cover:

- friend request acceptance
- game invite acceptance
- creating a game
- posting a turn

### E2E smoke tests

If time allows, add a small Playwright suite for:

- sign in
- create X01 game
- enter a turn
- finish a demo leg

## 10. Seed data expectations

Provide a seed script with a few users, for example:

- two already-friends users
- one pending friend request
- one pending game invite
- one sample completed `301 Single Out` or `501 Double Out` match
- one sample completed Cricket match

Document demo credentials clearly in `README.md`.

## 11. README requirements

Your README should explain:

- stack
- local setup
- env vars
- database bootstrapping
- migrations
- seed command
- auth setup
- test commands
- build command
- notable product decisions
- supported game modes
- current limitations / future roadmap

## 12. Definition of done

A scaffold is “done” only when:

- the app boots locally
- a reviewer can sign in
- a reviewer can send and accept a friend request
- a reviewer can create a game
- a reviewer can score at least one full `301` or `501` leg
- bust logic works
- single-out and double-out variants work
- stats update after completion
- tests and build pass

## 13. When making trade-offs

Prefer:

1. correct scoring rules
2. secure permissions
3. clean domain boundaries
4. simple UI
5. additional polish

A smaller but trustworthy scaffold is better than a broad but fragile one.
