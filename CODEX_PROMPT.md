# Codex prompt — scaffold a social darts scorer web app

You are working inside a writable repository and your job is to **scaffold a production-minded MVP** for a social darts scorer web app.

Do not stop at planning. Create files, install dependencies, wire the app, and leave the project in a runnable state.

## How to work

- Use the **latest stable, officially documented versions available at execution time** for Next.js, React, TypeScript, Tailwind CSS, shadcn/ui, Prisma, and the auth stack.
- Prefer **official docs** over memory.
- Use **pnpm** unless the environment strongly prefers npm.
- Start from **create-next-app recommended defaults** so the project uses:
  - TypeScript
  - Tailwind CSS
  - ESLint
  - App Router
  - `@/*` import alias
  - `AGENTS.md`
- Then install and configure **shadcn/ui** using the current CLI.
- Keep the app deployable on Vercel and runnable locally with PostgreSQL.
- Make reasonable choices without asking unnecessary questions. Document trade-offs in the README.

## Primary goal

Build an MVP for a darts scoring app where signed-in users can:

- manage their profile
- search for other users
- send / accept friend requests
- invite friends into games
- accept game invites from a unified inbox
- choose a game mode when creating a game
- score live matches dart-by-dart
- review stats and match history on profile pages

## Important product rule: define stats honestly

Do **not** pretend the app knows literal “aim accuracy” unless intended targets are recorded.

For v1, expose **measurable stats** only:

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

If you want true target-hit accuracy later, build that as a future practice mode with explicit intended-target input.

## MVP modes to fully implement

Fully implement these modes end-to-end:

### 1. X01

Treat the following as **first-class standard presets** in the create-game flow and game catalog:

- `301 Single Out`
- `301 Double Out`
- `501 Single Out`
- `501 Double Out`

Also support broader X01 presets such as `101`, `201`, `701`, `901`, and `1001` if it is clean, but the four presets above are **required** and should be easy to start from the UI.

Support:

- starting scores: `101`, `201`, `301`, `501`, `701`, `901`, `1001`
- single-in by default
- selectable out rules with at least:
  - single-out
  - double-out
- legs
- exact zero checkout
- bust handling

Bust behavior:
If a player's turn would leave a negative score, or leave an invalid finish under the selected out rule, the score must revert to the value at the **start of the turn** and the turn ends immediately.

### 2. Cricket
Support:

- Standard Cricket
- No-Score Cricket
- Cut-Throat only if it can be added cleanly without destabilizing the scaffold

Rules:
Targets are `20`, `19`, `18`, `17`, `16`, `15`, and bull.
Singles = 1 mark, doubles = 2, triples = 3.
Outer bull = 1 mark, inner bull = 2 marks.

### 3. Around the Clock
Support:

- progress from `1` through `20`
- optional bull finish
- first to complete wins

## Additional modes to show in the catalog as “coming soon”

Create catalog cards and rules descriptions for these modes, but do not fully implement them unless it is clean and fast:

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

Each card should include a short, human-readable rules description.

## Core product scope

### Authentication and user management

Implement:

- sign up
- sign in
- sign out
- protected app routes
- profile page with:
  - display name
  - handle
  - avatar placeholder
  - bio
  - stats summary
  - recent games
- user search by handle or display name

Use a current official auth solution that works well with Next.js + Prisma. If package naming or official guidance changed, adapt to the current official approach and document it.

### Friends

Implement:

- send friend request
- accept friend request
- decline friend request
- friends list
- request actions from profile pages
- prevention of duplicate requests and self-requests

### Inbox

Implement a unified inbox with sections for:

- friend requests
- game invites

Each item should support accept / decline actions and reflect status.

### Game creation

Implement a create-game flow where a signed-in user can:

- choose a supported game mode
- quickly pick standard presets for `301 Single Out`, `301 Double Out`, `501 Single Out`, and `501 Double Out`
- choose mode settings
- add players from their friends list
- choose player order
- create the game and send invitations

For MVP, players in private games must be existing users and friends. Guests are out of scope.

### Live scoring

The live scoring screen is the most important UI.

It must include:

- current player
- ordered scoreboard
- current turn display
- up to 3 darts per turn
- large score-entry controls
- undo last dart
- undo last turn if feasible
- bust / finish feedback
- mode-specific state:
  - X01 remaining score
  - Cricket marks and points
  - Around the Clock progress

## Throw input model

Build the scoring input around explicit dart entry.

### Valid base inputs

- `0`
- `1` through `20`
- `25`

### Valid multipliers

- single
- double
- triple

### Validation rules

- `0` always scores `0`
- `25 x 1 = 25`
- `25 x 2 = 50`
- `25 x 3` is invalid
- turns can end early on bust or checkout
- record actual darts thrown, not always 3 assumed darts

## Suggested technical stack

Use this stack unless the current official docs strongly recommend an equivalent alternative:

- Next.js App Router
- TypeScript
- Tailwind CSS
- shadcn/ui
- Prisma
- PostgreSQL
- Zod
- a current official auth package compatible with Next.js + Prisma
- Vitest for unit tests
- Playwright for minimal end-to-end smoke coverage if time allows

## Architecture requirements

### 1. Server-first design

- Prefer Server Components.
- Use client components only for interactive islands such as score entry, dialogs, and complex forms.
- Prefer server actions for first-party mutations when it keeps things simple.
- Use route handlers where fetch-based APIs make more sense.

### 2. Pure darts domain engine

Create a pure TypeScript scoring engine separate from React.

Suggested layout:

- `src/lib/darts/engine/`
- `src/lib/darts/modes/x01.ts`
- `src/lib/darts/modes/cricket.ts`
- `src/lib/darts/modes/around-the-clock.ts`
- `src/lib/darts/stats/`

The engine should handle:

- throw validation
- turn application
- bust logic
- finish detection
- undo
- stat derivation

### 3. Persistence model

Design Prisma models for at least:

- user / auth tables
- profile
- friend request
- friendship
- inbox items or typed notifications
- game invite
- game
- game participant
- leg
- turn
- dart throw
- cached user stats if helpful

Keep raw throws and turns as the source of truth. Cached aggregates are optional, but the historical audit trail is required.

### 4. Transactions and consistency

Use database transactions for multi-step writes such as:

- accepting a friend request
- accepting a game invite
- posting a turn
- finishing a leg or match
- updating cached aggregates

## Suggested routes

Create a route structure close to this:

- `/`
- `/sign-in`
- `/sign-up`
- `/dashboard`
- `/friends`
- `/inbox`
- `/profile/[handle]`
- `/games/new`
- `/games/[gameId]`
- `/games/[gameId]/summary`
- `/history`

## UX requirements

- mobile-first
- dark-mode friendly
- large tap targets for dart input
- strong visual hierarchy for the active player
- accessible labels and focus states
- no clutter on the scoring screen

Use shadcn/ui primitives where they fit, but do not over-componentize simple layouts.

## What to build now

### Required deliverables

1. bootstrap the Next.js app
2. configure shadcn/ui
3. set up Prisma + PostgreSQL
4. set up authentication
5. implement user profiles and search
6. implement friend requests and friendships
7. implement inbox with friend requests + game invites
8. implement create-game flow
9. implement live scoring for:
   - X01
   - Cricket
   - Around the Clock
10. implement history and stats pages
11. add seed/demo data
12. add tests for scoring logic
13. write a solid README
14. add `.env.example`

### Seed/demo expectations

Seed a few users and example relationships:

- two users who are already friends
- one pending friend request
- one pending game invite
- one completed `301 Single Out` or `501 Double Out` match
- one completed Cricket match

Document demo credentials in the README.

## Rules descriptions for the catalog

Use concise descriptions like these:

- **301 / 501 Single Out**: Start at 301 or 501 and count down to exactly zero; any valid scoring segment can finish the leg.
- **301 / 501 Double Out**: Start at 301 or 501 and count down to exactly zero; the winning dart must land in a double.
- **X01**: Start at a chosen score and count down to exactly zero. Optional double-out for standard competitive play.
- **Cricket**: Close 20 through 15 and bull with 3 marks each. Score points on numbers you have closed while opponents still have them open.
- **Around the Clock**: Hit numbers 1 through 20 in order, optionally finishing on the bull.
- **Shanghai**: Score on each round’s target number; hit single + double + triple of that target in one turn for an instant win.
- **Halve-It**: Hit the required target each round or your total score is halved.
- **Killer**: Claim a number, activate it, and attack opponents’ lives until one player remains.
- **Baseball**: Play nine innings on numbers 1 through 9; singles, doubles, and triples score runs.
- **Sudden Death**: Lowest score each round is eliminated until one player remains.
- **Football**: Hit the bull to gain possession, then score goals by hitting doubles.
- **English Cricket**: Batting and bowling style darts game inspired by cricket innings.
- **Chase the Dragon**: Hit trebles from 10 to 20 in sequence, then outer bull and bull.
- **180 Around the Clock**: Hit numbers in order and score singles/doubles/triples toward a 180-style total.
- **Snooker**: Alternate “reds” and “colours” in a dartboard adaptation of snooker.
- **51 by 5s**: Only 3-dart totals divisible by 5 score; points are that total divided by 5; first to 51 wins.

## Quality bar

Before stopping, make sure:

- lint passes
- typecheck passes
- unit tests pass
- build passes

## Acceptance test

A reviewer should be able to:

1. sign in with a demo account
2. browse to another user’s profile
3. send a friend request or accept an existing one
4. create a `301 Single Out`, `301 Double Out`, `501 Single Out`, or `501 Double Out` game with a friend
5. enter throws using the live scorepad
6. trigger a bust and see the score revert to start-of-turn
7. finish a leg on a valid checkout
8. play a Cricket game and see marks and points update correctly
9. open match history
10. view updated stats on a profile page

## Final note

Prioritize correctness for:

- scoring
- permissions
- persistence
- test coverage of game rules

Prefer a smaller, trustworthy MVP over a wide but fragile implementation.
