import "dotenv/config";
import { hash } from "bcryptjs";
import { PrismaClient, GameMode, Prisma } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

import { applyTurn, createGameState, type AnyModeState } from "../src/lib/darts/engine";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL is required for seeding.");
}

const pool = new Pool({ connectionString });
const adapter = new PrismaPg(pool);
const db = new PrismaClient({ adapter });

const demoUsers = [
  {
    email: "alex@darts.local",
    password: "Passw0rd!",
    handle: "alex180",
    displayName: "Alex Checkout",
    bio: "Loves 501 and coffee darts.",
  },
  {
    email: "jamie@darts.local",
    password: "Passw0rd!",
    handle: "jamie19",
    displayName: "Jamie Nineteen",
    bio: "Cricket grinder.",
  },
  {
    email: "sam@darts.local",
    password: "Passw0rd!",
    handle: "sam_bull",
    displayName: "Sam Bull",
    bio: "Around-the-clock practice addict.",
  },
  {
    email: "taylor@darts.local",
    password: "Passw0rd!",
    handle: "taydouble",
    displayName: "Taylor Double",
    bio: "Prefers double-out pressure.",
  },
];

type SeedTurn = {
  playerId: string;
  darts: { value: number; multiplier: 1 | 2 | 3 }[];
};

function extractTurnMetrics(mode: GameMode, state: AnyModeState) {
  if (mode === "X01" && state.mode === "X01") {
    const last = state.turnHistory[state.turnHistory.length - 1];
    return {
      startedValue: last?.startRemaining ?? null,
      endedValue: last?.endRemaining ?? null,
      totalScore: last?.total ?? 0,
      busted: last?.bust ?? false,
      checkoutAttempt: last?.checkoutAttempt ?? false,
      checkoutSuccess: last?.checkoutSuccess ?? false,
      checkoutValue: last?.checkoutValue ?? null,
      marksGained: 0,
      payloadJson: last ?? Prisma.JsonNull,
    };
  }

  if (mode === "CRICKET" && state.mode === "CRICKET") {
    const last = state.turnHistory[state.turnHistory.length - 1];
    return {
      startedValue: null,
      endedValue: null,
      totalScore: last?.pointsScored ?? 0,
      busted: false,
      checkoutAttempt: false,
      checkoutSuccess: false,
      checkoutValue: null,
      marksGained: last?.marksGained ?? 0,
      payloadJson: last ?? Prisma.JsonNull,
    };
  }

  const last = state.mode === "AROUND_THE_CLOCK" ? state.turnHistory[state.turnHistory.length - 1] : null;
  return {
    startedValue: last?.startProgress ?? null,
    endedValue: last?.endProgress ?? null,
    totalScore: 0,
    busted: false,
    checkoutAttempt: false,
    checkoutSuccess: false,
    checkoutValue: null,
    marksGained: 0,
    payloadJson: last ?? Prisma.JsonNull,
  };
}

async function createCompletedGame(params: {
  mode: GameMode;
  settingsJson: object;
  createdById: string;
  playerIds: string[];
  turns: SeedTurn[];
  startedAt: Date;
  completedAt: Date;
}) {
  const game = await db.game.create({
    data: {
      mode: params.mode,
      status: "ACTIVE",
      settingsJson: params.settingsJson,
      createdById: params.createdById,
      startedAt: params.startedAt,
      participants: {
        create: params.playerIds.map((userId, index) => ({
          userId,
          order: index,
          status: "ACCEPTED",
          acceptedAt: params.startedAt,
        })),
      },
      legs: {
        create: {
          index: 1,
        },
      },
    },
    include: {
      legs: true,
    },
  });

  let state = createGameState(params.playerIds, params.settingsJson as never);
  let turnNumber = 1;

  for (const turn of params.turns) {
    state = applyTurn(params.mode, state, turn.darts);
    const metrics = extractTurnMetrics(params.mode, state);

    const createdTurn = await db.turn.create({
      data: {
        gameId: game.id,
        legId: game.legs[0]?.id,
        playerId: turn.playerId,
        turnNumber,
        mode: params.mode,
        ...metrics,
      },
    });

    await db.dartThrow.createMany({
      data: turn.darts.map((dart, index) => ({
        turnId: createdTurn.id,
        gameId: game.id,
        playerId: turn.playerId,
        dartIndex: index + 1,
        value: dart.value,
        multiplier: dart.multiplier,
        score: dart.value === 25 ? (dart.multiplier === 2 ? 50 : 25) : dart.value * dart.multiplier,
        target: dart.value === 25 ? "BULL" : String(dart.value),
      })),
    });

    turnNumber += 1;
  }

  await db.game.update({
    where: { id: game.id },
    data: {
      status: "COMPLETED",
      completedAt: params.completedAt,
      stateJson: state as object,
      legs: {
        updateMany: {
          where: { gameId: game.id, index: 1 },
          data: {
            winnerId: (state as { winnerId?: string }).winnerId,
            completedAt: params.completedAt,
          },
        },
      },
    },
  });

  return game;
}

async function main() {
  await db.dartThrow.deleteMany();
  await db.turn.deleteMany();
  await db.gameInvite.deleteMany();
  await db.gameParticipant.deleteMany();
  await db.leg.deleteMany();
  await db.game.deleteMany();
  await db.friendRequest.deleteMany();
  await db.friendship.deleteMany();
  await db.session.deleteMany();
  await db.account.deleteMany();
  await db.profile.deleteMany();
  await db.user.deleteMany();

  const createdUsers: Record<string, { id: string; handle: string; email: string; password: string }> = {};

  for (const user of demoUsers) {
    const passwordHash = await hash(user.password, 12);
    const created = await db.user.create({
      data: {
        email: user.email,
        passwordHash,
        handle: user.handle,
        displayName: user.displayName,
        profile: {
          create: {
            bio: user.bio,
          },
        },
      },
      select: {
        id: true,
        handle: true,
        email: true,
      },
    });

    createdUsers[user.handle] = {
      id: created.id,
      handle: created.handle,
      email: created.email,
      password: user.password,
    };
  }

  const alex = createdUsers.alex180;
  const jamie = createdUsers.jamie19;
  const sam = createdUsers.sam_bull;
  const taylor = createdUsers.taydouble;

  if (!alex || !jamie || !sam || !taylor) {
    throw new Error("Seed users missing");
  }

  await db.friendship.createMany({
    data: [
      { userAId: alex.id, userBId: jamie.id },
      { userAId: alex.id, userBId: taylor.id },
    ],
  });

  await db.friendRequest.create({
    data: {
      fromUserId: sam.id,
      toUserId: alex.id,
      status: "PENDING",
    },
  });

  const now = new Date();
  const x01Game = await createCompletedGame({
    mode: "X01",
    settingsJson: { mode: "X01", startScore: 301, outRule: "SINGLE_OUT" },
    createdById: alex.id,
    playerIds: [alex.id, jamie.id],
    turns: [
      { playerId: alex.id, darts: [{ value: 20, multiplier: 3 }, { value: 20, multiplier: 3 }, { value: 20, multiplier: 1 }] },
      { playerId: jamie.id, darts: [{ value: 20, multiplier: 1 }, { value: 19, multiplier: 1 }, { value: 12, multiplier: 1 }] },
      { playerId: alex.id, darts: [{ value: 20, multiplier: 3 }, { value: 20, multiplier: 2 }, { value: 1, multiplier: 1 }] },
      { playerId: jamie.id, darts: [{ value: 20, multiplier: 2 }, { value: 20, multiplier: 1 }, { value: 20, multiplier: 1 }] },
      { playerId: alex.id, darts: [{ value: 20, multiplier: 3 }, { value: 20, multiplier: 2 }, { value: 0, multiplier: 1 }] },
      { playerId: jamie.id, darts: [{ value: 20, multiplier: 1 }, { value: 20, multiplier: 1 }, { value: 20, multiplier: 1 }] },
      { playerId: alex.id, darts: [{ value: 20, multiplier: 1 }, { value: 20, multiplier: 1 }, { value: 0, multiplier: 1 }] },
      { playerId: jamie.id, darts: [{ value: 20, multiplier: 1 }, { value: 1, multiplier: 1 }, { value: 0, multiplier: 1 }] },
      { playerId: alex.id, darts: [{ value: 10, multiplier: 1 }, { value: 10, multiplier: 1 }, { value: 0, multiplier: 1 }] },
      { playerId: jamie.id, darts: [{ value: 20, multiplier: 1 }, { value: 20, multiplier: 1 }, { value: 20, multiplier: 1 }] },
      { playerId: alex.id, darts: [{ value: 10, multiplier: 1 }, { value: 10, multiplier: 1 }] },
    ],
    startedAt: new Date(now.getTime() - 7 * 24 * 3600 * 1000),
    completedAt: new Date(now.getTime() - 7 * 24 * 3600 * 1000 + 40 * 60 * 1000),
  });

  await createCompletedGame({
    mode: "CRICKET",
    settingsJson: { mode: "CRICKET", variant: "STANDARD" },
    createdById: jamie.id,
    playerIds: [jamie.id, alex.id],
    turns: [
      { playerId: jamie.id, darts: [{ value: 20, multiplier: 3 }, { value: 19, multiplier: 2 }, { value: 18, multiplier: 1 }] },
      { playerId: alex.id, darts: [{ value: 20, multiplier: 2 }, { value: 19, multiplier: 1 }, { value: 17, multiplier: 1 }] },
      { playerId: jamie.id, darts: [{ value: 18, multiplier: 2 }, { value: 17, multiplier: 2 }, { value: 16, multiplier: 2 }] },
      { playerId: alex.id, darts: [{ value: 20, multiplier: 1 }, { value: 19, multiplier: 2 }, { value: 18, multiplier: 1 }] },
      { playerId: jamie.id, darts: [{ value: 15, multiplier: 3 }, { value: 25, multiplier: 2 }, { value: 16, multiplier: 1 }] },
      { playerId: alex.id, darts: [{ value: 17, multiplier: 2 }, { value: 16, multiplier: 2 }, { value: 15, multiplier: 1 }] },
      { playerId: jamie.id, darts: [{ value: 16, multiplier: 2 }, { value: 15, multiplier: 1 }, { value: 25, multiplier: 1 }] },
      { playerId: alex.id, darts: [{ value: 15, multiplier: 2 }, { value: 25, multiplier: 2 }, { value: 20, multiplier: 1 }] },
      { playerId: jamie.id, darts: [{ value: 25, multiplier: 2 }] },
    ],
    startedAt: new Date(now.getTime() - 3 * 24 * 3600 * 1000),
    completedAt: new Date(now.getTime() - 3 * 24 * 3600 * 1000 + 30 * 60 * 1000),
  });

  const pendingGame = await db.game.create({
    data: {
      mode: "X01",
      status: "PENDING",
      settingsJson: { mode: "X01", startScore: 501, outRule: "DOUBLE_OUT" },
      createdById: alex.id,
      participants: {
        create: [
          { userId: alex.id, order: 0, status: "ACCEPTED", acceptedAt: new Date() },
          { userId: sam.id, order: 1, status: "PENDING" },
        ],
      },
      legs: {
        create: { index: 1 },
      },
    },
  });

  await db.gameInvite.create({
    data: {
      gameId: pendingGame.id,
      fromUserId: alex.id,
      toUserId: sam.id,
      status: "PENDING",
    },
  });

  console.log("Seed complete.");
  console.log("Demo credentials:");
  for (const user of Object.values(createdUsers)) {
    console.log(`- ${user.email} / Passw0rd! (${user.handle})`);
  }
  console.log(`Completed X01 game: ${x01Game.id}`);
  console.log(`Pending game invite: ${pendingGame.id}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
    await pool.end();
  });
