"use server";

import type { GameMode } from "@prisma/client";
import { Prisma } from "@prisma/client";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { applyTurn, undoLastTurn } from "@/lib/darts/engine";
import { createGameSchema, submitTurnSchema } from "@/lib/validations/games";
import { getPlayType, replayState } from "@/features/games/helpers";
import { publishGameEvent } from "@/lib/realtime/game-events";
import { publishUserEvent } from "@/lib/realtime/user-events";
import { sendGameInviteEmail } from "@/lib/notifications/email";

function parseOrder(input: string): string[] {
  return input
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

export async function createGameAction(formData: FormData) {
  const me = await requireUser();

  const mode = String(formData.get("mode") ?? "X01");
  const playerOrder = String(formData.get("playerOrder") ?? me.id);

  const baseInput = {
    mode,
    playType: String(formData.get("playType") ?? "LOCAL"),
    startScore: String(formData.get("startScore") ?? "301"),
    outRule: String(formData.get("outRule") ?? "SINGLE_OUT"),
    variant: String(formData.get("variant") ?? "STANDARD"),
    bullFinish: String(formData.get("bullFinish") ?? "false"),
    playerOrder,
  };

  const parsed = createGameSchema.safeParse(baseInput);
  if (!parsed.success) {
    return;
  }

  const invitedIds = formData
    .getAll("invitee")
    .map((id) => String(id))
    .filter((id) => id !== me.id);

  const friendRows = await db.friendship.findMany({
    where: {
      OR: [{ userAId: me.id }, { userBId: me.id }],
    },
  });

  const friendIds = new Set(
    friendRows.map((f) => (f.userAId === me.id ? f.userBId : f.userAId)),
  );

  for (const invitedId of invitedIds) {
    if (!friendIds.has(invitedId)) {
      return;
    }
  }

  const order = parseOrder(parsed.data.playerOrder);
  const allPlayerIds = Array.from(new Set([me.id, ...invitedIds]));
  const ordered = order.filter((id) => allPlayerIds.includes(id));

  for (const id of allPlayerIds) {
    if (!ordered.includes(id)) {
      ordered.push(id);
    }
  }

  const settingsJson =
    parsed.data.mode === "X01"
      ? {
          playType: parsed.data.playType,
          startScore: Number(parsed.data.startScore) as 101 | 201 | 301 | 501 | 701 | 901 | 1001,
          outRule: parsed.data.outRule,
        }
      : parsed.data.mode === "CRICKET"
        ? { playType: parsed.data.playType, variant: parsed.data.variant }
        : { playType: parsed.data.playType, bullFinish: parsed.data.bullFinish === "true" };

  const isLocal = parsed.data.playType === "LOCAL";
  const gameMode = parsed.data.mode as GameMode;

  const game = await db.$transaction(async (tx) => {
    const createdGame = await tx.game.create({
      data: {
        mode: parsed.data.mode as GameMode,
        status: isLocal || invitedIds.length === 0 ? "ACTIVE" : "PENDING",
        settingsJson,
        stateJson: Prisma.JsonNull,
        createdById: me.id,
        startedAt: isLocal || invitedIds.length === 0 ? new Date() : null,
        participants: {
          create: ordered.map((userId, index) => ({
            userId,
            order: index,
            status: isLocal ? "ACCEPTED" : userId === me.id ? "ACCEPTED" : "PENDING",
            acceptedAt: isLocal || userId === me.id ? new Date() : null,
          })),
        },
        legs: {
          create: {
            index: 1,
          },
        },
      },
      select: { id: true },
    });

    if (!isLocal && invitedIds.length > 0) {
      await tx.gameInvite.createMany({
        data: invitedIds.map((toUserId) => ({
          gameId: createdGame.id,
          fromUserId: me.id,
          toUserId,
          status: "PENDING",
        })),
      });
    }

    return createdGame;
  });

  revalidatePath("/dashboard");
  revalidatePath("/inbox");

  if (!isLocal && invitedIds.length > 0) {
    const invitees = await db.user.findMany({
      where: { id: { in: invitedIds } },
      select: { id: true, email: true },
    });

    for (const invitee of invitees) {
      publishUserEvent({
        type: "game_invite_received",
        userId: invitee.id,
        timestamp: Date.now(),
        payload: {
          gameId: game.id,
          inviterName: me.displayName,
          mode: gameMode,
        },
      });
    }

    await Promise.allSettled(
      invitees.map((invitee) =>
        sendGameInviteEmail({
          to: invitee.email,
          inviterName: me.displayName,
          mode: gameMode,
          gameId: game.id,
        }),
      ),
    );
  }

  redirect(`/games/${game.id}`);
}

export async function respondGameInviteAction(inviteId: string, accept: boolean) {
  const me = await requireUser();
  let gameId: string | null = null;
  let gameStarted = false;

  await db.$transaction(async (tx) => {
    const invite = await tx.gameInvite.findUnique({ where: { id: inviteId } });
    if (!invite || invite.toUserId !== me.id || invite.status !== "PENDING") {
      throw new Error("Invalid invite.");
    }
    gameId = invite.gameId;

    await tx.gameInvite.update({
      where: { id: inviteId },
      data: {
        status: accept ? "ACCEPTED" : "DECLINED",
        respondedAt: new Date(),
      },
    });

    await tx.gameParticipant.update({
      where: {
        gameId_userId: {
          gameId: invite.gameId,
          userId: me.id,
        },
      },
      data: {
        status: accept ? "ACCEPTED" : "DECLINED",
        acceptedAt: accept ? new Date() : null,
      },
    });

    const acceptedCount = await tx.gameParticipant.count({
      where: {
        gameId: invite.gameId,
        status: "ACCEPTED",
      },
    });

    const currentGame = await tx.game.findUnique({
      where: { id: invite.gameId },
      select: { status: true },
    });

    if (currentGame && currentGame.status === "PENDING" && acceptedCount >= 2) {
      await tx.game.update({
        where: { id: invite.gameId },
        data: {
          status: "ACTIVE",
          startedAt: new Date(),
        },
      });
      gameStarted = true;
    }
  });

  if (gameId) {
    publishGameEvent({
      type: "invite_response",
      gameId,
      timestamp: Date.now(),
      payload: { accepted: accept, userId: me.id },
    });
  }

  if (gameStarted && gameId) {
    publishGameEvent({
      type: "game_started",
      gameId,
      timestamp: Date.now(),
    });
  }

  revalidatePath("/inbox");
  revalidatePath("/dashboard");
}

export async function submitTurnAction(input: unknown) {
  const me = await requireUser();
  const parsed = submitTurnSchema.safeParse(input);

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid turn." };
  }

  const { gameId, darts } = parsed.data;

  const game = await db.game.findUnique({
    where: { id: gameId },
    include: {
      participants: {
        orderBy: { order: "asc" },
      },
      turns: {
        include: {
          darts: {
            orderBy: { dartIndex: "asc" },
          },
        },
        orderBy: { turnNumber: "asc" },
      },
      legs: {
        orderBy: { index: "asc" },
        take: 1,
      },
    },
  });

  if (!game) {
    return { error: "Game not found." };
  }

  const meParticipant = game.participants.find((p) => p.userId === me.id && p.status === "ACCEPTED");
  if (!meParticipant) {
    return { error: "Not authorized for this game." };
  }

  if (game.status !== "ACTIVE") {
    return { error: "Game is not active." };
  }

  const state = replayState(game, game.participants, game.turns);
  const settings = game.settingsJson as { playType?: "LOCAL" | "REMOTE" } | null;
  const playType = settings?.playType ?? "REMOTE";

  const currentPlayerId =
    state.mode === "X01"
      ? state.players[state.currentPlayerIndex]?.playerId
      : state.mode === "CRICKET"
        ? state.players[state.currentPlayerIndex]?.playerId
        : state.players[state.currentPlayerIndex]?.playerId;

  if (!currentPlayerId) {
    return { error: "No current player available." };
  }

  if (playType === "LOCAL") {
    if (me.id !== game.createdById) {
      return { error: "Only host can enter local game scores." };
    }
  } else if (currentPlayerId !== me.id) {
    return { error: "It is not your turn." };
  }

  const nextState = applyTurn(game.mode, state, darts);
  const beforeTurns =
    state.mode === "X01"
      ? state.turnHistory.length
      : state.mode === "CRICKET"
        ? state.turnHistory.length
        : state.turnHistory.length;

  const afterTurns =
    nextState.mode === "X01"
      ? nextState.turnHistory.length
      : nextState.mode === "CRICKET"
        ? nextState.turnHistory.length
        : nextState.turnHistory.length;

  if (afterTurns === beforeTurns) {
    return { error: nextState.lastEvent?.message ?? "Turn rejected." };
  }

  const lastTurn =
    nextState.mode === "X01"
      ? nextState.turnHistory[nextState.turnHistory.length - 1]
      : nextState.mode === "CRICKET"
        ? nextState.turnHistory[nextState.turnHistory.length - 1]
        : nextState.turnHistory[nextState.turnHistory.length - 1];

  const turnNumber = game.turns.length + 1;
  const leg = game.legs[0];

  await db.$transaction(async (tx) => {
    const createdTurn = await tx.turn.create({
      data: {
        gameId: game.id,
        legId: leg?.id,
        playerId: currentPlayerId,
        turnNumber,
        mode: game.mode,
        startedValue:
          nextState.mode === "X01"
            ? (lastTurn as { startRemaining: number }).startRemaining
            : nextState.mode === "AROUND_THE_CLOCK"
              ? (lastTurn as { startProgress: number }).startProgress
              : null,
        endedValue:
          nextState.mode === "X01"
            ? (lastTurn as { endRemaining: number }).endRemaining
            : nextState.mode === "AROUND_THE_CLOCK"
              ? (lastTurn as { endProgress: number }).endProgress
              : null,
        totalScore: (lastTurn as { total?: number }).total ?? (lastTurn as { pointsScored?: number }).pointsScored ?? 0,
        busted: (lastTurn as { bust?: boolean }).bust ?? false,
        checkoutAttempt: (lastTurn as { checkoutAttempt?: boolean }).checkoutAttempt ?? false,
        checkoutSuccess: (lastTurn as { checkoutSuccess?: boolean }).checkoutSuccess ?? false,
        checkoutValue: (lastTurn as { checkoutValue?: number }).checkoutValue,
        marksGained: (lastTurn as { marksGained?: number }).marksGained ?? 0,
        payloadJson: lastTurn as object,
      },
    });

    await tx.dartThrow.createMany({
      data: darts.map((dart, idx) => ({
        turnId: createdTurn.id,
        gameId: game.id,
        playerId: currentPlayerId,
        dartIndex: idx + 1,
        value: dart.value,
        multiplier: dart.multiplier,
        score: dart.value === 25 ? (dart.multiplier === 2 ? 50 : 25) : dart.value * dart.multiplier,
        target: dart.value === 25 ? "BULL" : String(dart.value),
      })),
    });

    const gameUpdate: {
      stateJson: object;
      status?: "ACTIVE" | "COMPLETED";
      completedAt?: Date;
    } = {
      stateJson: nextState as object,
    };

    if (nextState.status === "FINISHED") {
      gameUpdate.status = "COMPLETED";
      gameUpdate.completedAt = new Date();

      if (leg && nextState.winnerId) {
        await tx.leg.update({
          where: { id: leg.id },
          data: {
            winnerId: nextState.winnerId,
            completedAt: new Date(),
          },
        });
      }
    }

    await tx.game.update({
      where: { id: game.id },
      data: gameUpdate,
    });
  });

  publishGameEvent({
    type: nextState.status === "FINISHED" ? "game_finished" : "turn_submitted",
    gameId: game.id,
    timestamp: Date.now(),
    payload: {
      playerId: currentPlayerId,
      turnNumber,
    },
  });

  revalidatePath(`/games/${game.id}`);
  revalidatePath(`/games/${game.id}/summary`);
  revalidatePath("/history");
  revalidatePath(`/profile/${me.handle}`);

  return { ok: true, message: nextState.lastEvent?.message };
}

export async function undoLastTurnAction(gameId: string) {
  const me = await requireUser();

  const game = await db.game.findUnique({
    where: { id: gameId },
    include: {
      participants: true,
      turns: {
        include: { darts: true },
        orderBy: { turnNumber: "asc" },
      },
    },
  });

  if (!game) {
    return { error: "Game not found." };
  }

  const meParticipant = game.participants.find((p) => p.userId === me.id && p.status === "ACCEPTED");
  if (!meParticipant) {
    return { error: "Not authorized." };
  }

  const lastTurn = game.turns[game.turns.length - 1];
  if (!lastTurn) {
    return { error: "No turns to undo." };
  }

  const stateBeforeUndo = replayState(game, game.participants, game.turns);
  const stateAfterUndo = undoLastTurn(game.mode, stateBeforeUndo);

  await db.$transaction(async (tx) => {
    await tx.dartThrow.deleteMany({ where: { turnId: lastTurn.id } });
    await tx.turn.delete({ where: { id: lastTurn.id } });

    await tx.game.update({
      where: { id: game.id },
      data: {
        status: "ACTIVE",
        completedAt: null,
        stateJson: stateAfterUndo as object,
      },
    });
  });

  publishGameEvent({
    type: "turn_undone",
    gameId: game.id,
    timestamp: Date.now(),
    payload: {
      turnId: lastTurn.id,
    },
  });

  revalidatePath(`/games/${game.id}`);
  revalidatePath("/history");

  return { ok: true };
}

export async function revertLastDartAction(gameId: string) {
  const me = await requireUser();

  const game = await db.game.findUnique({
    where: { id: gameId },
    include: {
      participants: true,
      turns: {
        include: {
          darts: {
            orderBy: { dartIndex: "asc" },
          },
        },
        orderBy: { turnNumber: "asc" },
      },
      legs: {
        orderBy: { index: "asc" },
        take: 1,
      },
    },
  });

  if (!game) {
    return { error: "Game not found." };
  }

  const meParticipant = game.participants.find((p) => p.userId === me.id && p.status === "ACCEPTED");
  if (!meParticipant) {
    return { error: "Not authorized." };
  }

  if (game.status !== "ACTIVE" && game.status !== "COMPLETED") {
    return { error: "Game is not active." };
  }

  if (getPlayType(game) !== "LOCAL") {
    return { error: "Dart revert is local-mode only." };
  }

  if (me.id !== game.createdById) {
    return { error: "Only host can revert local game throws." };
  }

  const lastTurn = game.turns[game.turns.length - 1];
  if (!lastTurn) {
    return { error: "No throws to revert." };
  }

  const lastDart = lastTurn.darts[lastTurn.darts.length - 1];
  if (!lastDart) {
    return { error: "No throws to revert." };
  }

  const preservedDarts = lastTurn.darts
    .slice(0, -1)
    .map((dart) => ({ value: dart.value, multiplier: dart.multiplier as 1 | 2 | 3 }));

  const stateBeforeUndo = replayState(game, game.participants, game.turns);
  const nextState = undoLastTurn(game.mode, stateBeforeUndo);

  await db.$transaction(async (tx) => {
    await tx.dartThrow.deleteMany({ where: { turnId: lastTurn.id } });
    await tx.turn.delete({ where: { id: lastTurn.id } });

    await tx.game.update({
      where: { id: game.id },
      data: {
        status: "ACTIVE",
        completedAt: null,
        stateJson: nextState as object,
      },
    });
  });

  publishGameEvent({
    type: "turn_undone",
    gameId: game.id,
    timestamp: Date.now(),
    payload: {
      turnId: lastTurn.id,
      dartId: lastDart.id,
    },
  });

  revalidatePath(`/games/${game.id}`);
  revalidatePath(`/games/${game.id}/summary`);
  revalidatePath("/history");

  return { ok: true, preservedDarts };
}
