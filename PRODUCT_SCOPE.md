# Darts Scorer — Enhanced Product Scope

## Product summary

Build a mobile-first social darts scorer web app where authenticated users can create matches, invite friends, score games dart-by-dart, and review meaningful stats and match history.

The app should feel like a fast scoreboard first, with social features wrapped around it:

- create a game quickly
- invite friends
- track turns and scores reliably
- handle busts and win conditions correctly
- persist match history and player stats
- make friend requests and game invites manageable from a single inbox

## Product goals

1. Let users start and score a darts game in under a minute.
2. Make scoring trustworthy: every turn and dart should be auditable.
3. Support social play: friends, invites, profiles, inbox.
4. Show useful, measurable player stats without pretending to know “true aim accuracy”.
5. Build the game engine so more modes can be added cleanly over time.

## Important product decision: measurable stats vs “aim accuracy”

Do **not** treat “accuracy” as literal aim accuracy unless the app also records the player’s intended target before each throw.

For the base product, expose **measurable performance stats** instead:

- games played
- wins / losses / win rate
- 3-dart average (X01)
- first-9 average (X01)
- doubles hit rate
- triples hit rate
- bull hit rate
- checkout attempts / checkout success rate
- highest finish
- 180 count / ton+ count
- cricket marks per round
- recent matches and form

If a later practice mode records intended targets, then true target-hit accuracy can be added separately.

## Core user stories

### Authentication and identity

- As a visitor, I can sign up, sign in, and sign out.
- As a signed-in user, I have a public profile with handle, display name, avatar, short bio, stats, and match history.
- As a signed-in user, I can search for other users and open their profile pages.

### Friends and social graph

- As a signed-in user, I can send a friend request from another user’s profile.
- As a signed-in user, I can accept or decline friend requests from my inbox.
- As a signed-in user, I can see my friends list.
- As a signed-in user, I can invite only my friends into a private game.

### Inbox

- As a signed-in user, I can see friend requests and game invites in one inbox.
- As a signed-in user, I can accept or decline game invites from the inbox.
- As a signed-in user, I can see unread counts and item status.

### Game setup

- As a signed-in user, I can create a game and choose a game mode.
- As a signed-in user, I can quickly start `301 Single Out`, `301 Double Out`, `501 Single Out`, or `501 Double Out`.
- As a signed-in user, I can configure mode-specific settings.
- As a signed-in user, I can add friends as players.
- As a signed-in user, I can choose player order.

### Live scoring

- As a player, I can enter each dart from the UI.
- As a player, I can select a segment value and multiplier.
- As a player, I can see the current turn, darts thrown, remaining score or progress, and whose turn it is.
- As a player, I can undo the last dart or last turn if I entered something incorrectly.
- As a player, I can finish a leg/game and see the result immediately.

### History and stats

- As a signed-in user, I can review completed games.
- As a signed-in user, I can see profile stats that are derived from historical throws and results.
- As a signed-in user, I can view recent matches and opponents.

## Scope boundaries

### In scope for the initial scaffold

- Next.js App Router app
- authentication and sessions
- users, profiles, friend requests, friendships
- inbox with friend requests and game invites
- game creation flow
- game engine abstraction
- live scoring UI
- persistent match storage
- user stats and match history
- tests for scoring logic
- demo seed data

### Out of scope for the first scaffold

- real-time multiplayer synchronization across multiple devices
- guest players without accounts
- tournaments / leagues
- advanced privacy controls
- voice input
- camera / image recognition scoring
- payments / subscriptions
- push notifications
- offline-first sync

## Primary information architecture

### Main app areas

- Dashboard
- Friends
- Inbox
- Profile
- Create Game
- Live Game
- Game Summary / Match History
- Settings

### Suggested routes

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

## Core data concepts

### Users and social

- `User`
- `Profile`
- `FriendRequest`
- `Friendship`
- `InboxItem` or separate typed notifications
- `GameInvite`

### Games and scoring

- `Game`
- `GameParticipant`
- `Leg` (needed for X01 and future competitive formats)
- `Turn`
- `DartThrow`
- `GameMode`
- `GameSettings`
- `StatsSnapshot` or cached aggregates

## Scoring input model

The score entry UI should be optimized for touch and fast turn entry.

### Throw input requirements

Support these base inputs:

- miss / 0
- 1 through 20
- 25 (bull)

Support these multipliers:

- single
- double
- triple

### Validation rules

- `0` / miss always scores 0
- `25 x 1 = 25`
- `25 x 2 = 50`
- `25 x 3` is invalid
- `0` ignores multiplier
- a turn can end early if a mode busts or a player checks out before dart 3

### Turn UX expectations

- show up to 3 darts per turn
- show calculated turn total
- show current player and next player
- show remaining score / marks / progress depending on mode
- allow undo of last dart and last turn
- show bust or finish feedback clearly

## General match concepts

These concepts should be modeled so multiple modes can reuse them:

- a turn consists of up to 3 darts
- matches can have multiple players
- some modes use legs / sets, others do not
- starting player can rotate between legs
- some modes use score countdown, others use marks or progress
- some modes bust / revert the turn, others simply score zero for the missed target
- every mode should expose a pure “apply throw / apply turn” rule engine

## Game mode catalog

Many darts modes vary by region or local house rules. For v1, choose a single clearly documented ruleset per mode and keep room for future variants.

### Category A — MVP modes to implement fully

#### 1. X01 (101 / 201 / 301 / 501 / 701 / 901 / 1001)

Classic countdown darts. Each player starts on a chosen score and subtracts each throw until reaching exactly zero.

**Required first-class presets in the UI:**

- `301 Single Out`
- `301 Double Out`
- `501 Single Out`
- `501 Double Out`

These should appear as obvious, quick-start choices in the game creation flow, not only as hidden combinations inside an advanced settings panel.

Core rules for v1:

- configurable starting score
- default: single-in
- selectable out rules with at least:
  - single-out
  - double-out
- bust when a turn would take the score below zero
- bust when a player reaches zero without satisfying the selected out rule
- on bust, revert the score to the value at the start of the turn and end the turn
- support legs
- record darts actually thrown, not assumed 3 darts every turn

Why it matters:
This is the most important competitive format and should be the strongest implementation in the app.

#### 2. Cricket (Standard + No-Score; Cut-Throat optional)

Strategic mode focused on 20, 19, 18, 17, 16, 15, and the bull.

Core rules:

- each target needs 3 marks to close
- single = 1 mark, double = 2, triple = 3
- outer bull = 1 mark, inner bull = 2 marks
- in standard scoring, once you have closed a number and an opponent has not, extra marks score points
- in no-score cricket, the first to close all targets wins
- cut-throat can be added if time, where extra points are scored against opponents instead of for yourself

Why it matters:
It is one of the most common non-X01 darts formats and proves the engine can handle marks-based games.

#### 3. Around the Clock

Players must hit numbers in order from 1 to 20, optionally followed by the bull.

Core rules for v1:

- any matching segment counts by default
- progress advances only when the current required number is hit
- optional bull finish after 20
- first player to complete the sequence wins

Why it matters:
It is simple, popular, and ideal for showing that the engine can support progression-based games.

### Category B — next-wave modes to expose in the catalog and prioritize after MVP

#### 4. Shanghai

Round-based number game. Players score on the current target number, and hitting single + double + triple of that target in one turn is a “Shanghai” instant win.

Implementation note:
House rules vary. Document the chosen round structure clearly in the UI.

#### 5. Halve-It

Players aim at a different required target each round. If they miss every dart in a round, their total score is halved.

Implementation note:
Make the round target schedule configurable later.

#### 6. Killer

Elimination game where players claim a personal number and attack opponents’ lives after activating their own number.

Implementation note:
Variants differ; choose one ruleset and keep it explicit.

#### 7. Baseball

Nine innings. In inning 1, score on 1s; inning 2 on 2s; and so on through 9. Singles, doubles, and triples count as 1, 2, and 3 runs.

#### 8. Sudden Death

All players throw three darts each round. The lowest-scoring player is eliminated. Continue until one player remains.

### Category C — later / extended catalog support

#### 9. English Cricket

A cricket-inspired two-side game with batting and bowling phases rather than marks on 15–20 + bull.

#### 10. Football

Hit the bull to gain possession, then score goals by hitting doubles.

#### 11. Chase the Dragon

Hit trebles from 10 through 20 in sequence, then outer bull and bull.

#### 12. 180 Around the Clock

Hit 1 through 20 in order, but score singles/doubles/triples as points toward a maximum of 180.

#### 13. Snooker

Alternate “reds” and “colours” on a dartboard-inspired snooker scoring system.

#### 14. 51 by 5s

Score only when a full 3-dart turn total is divisible by 5; points awarded are that total divided by 5; first to 51 wins.

## MVP feature breakdown

### 1. Authentication

- email/password or a modern equivalent supported by the chosen auth library
- protected app routes
- session-aware navigation
- sign-in and sign-up pages

### 2. Profiles

- handle
- display name
- avatar
- bio
- favorite mode (optional)
- stats summary
- recent games
- friend request action

### 3. Friends

- search users
- send request
- accept / decline request
- list current friends
- prevent duplicate requests / self-request

### 4. Inbox

- tabs or grouped lists for:
  - friend requests
  - game invites
- accept / decline actions
- unread badge counts

### 5. Create game

- choose a supported game mode
- quickly start `301 Single Out`, `301 Double Out`, `501 Single Out`, or `501 Double Out`
- choose settings
- add eligible friend players
- set turn order
- create game and invite participants

### 6. Live game screen

- compact scoreboard
- player list and current turn
- throw entry pad
- current turn preview
- undo controls
- bust / finish feedback
- leg result modal
- end-of-match summary

### 7. History and stats

- completed games list
- game detail / summary screen
- profile stats cards
- per-mode highlights

## Stats definitions for v1

### Global profile stats

- games played
- wins
- losses
- win rate
- favorite mode
- recent form

### X01 stats

- 3-dart average
- first-9 average
- highest finish
- checkout attempts
- checkout success rate
- doubles hit %
- triples hit %
- 180 count
- 140+ count
- best leg darts

### Cricket stats

- marks per round
- scoring darts landed on open numbers
- wins
- average closure speed

### Generic throw distribution

- total darts thrown
- singles / doubles / triples hit
- bulls hit
- misses

## UX principles

- mobile-first
- large tap targets for score entry
- dark mode friendly
- low-latency feel
- readable at a distance, like a pub scoreboard
- accessible contrast and keyboard support
- avoid modal overload during live scoring

## Reliability principles

- scoring logic must be deterministic and unit-tested
- game state updates should be transactional
- invalid throws should be blocked before persistence
- bust logic should never partially apply a turn
- every completed game should leave a reproducible audit trail of turns and darts

## Suggested release phases

### Phase 1 — scaffold + strong MVP
- auth
- social graph
- inbox
- X01
- Cricket
- Around the Clock
- history + stats
- seed/demo data

### Phase 2 — broaden mode support
- Shanghai
- Halve-It
- Killer
- Baseball
- Sudden Death

### Phase 3 — advanced product depth
- English Cricket
- Football
- Chase the Dragon
- 180 Around the Clock
- Snooker
- richer privacy controls
- multi-device realtime
- practice mode with intended-target accuracy tracking

## Acceptance criteria for the scaffold

A reviewer should be able to:

1. create or use demo accounts
2. sign in
3. send a friend request from one user to another
4. accept that request in the inbox
5. create a game with a supported mode and invite a friend
6. accept the invite
7. score a full `301` or `501` leg, including both single-out and double-out checkout behavior
8. score a Cricket game and see marks/points update correctly
9. view completed match history
10. open a profile and see updated stats
