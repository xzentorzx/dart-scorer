import { getServerSession } from "next-auth";

import { authOptions } from "@/lib/auth/auth-options";
import { db } from "@/lib/db";
import { replayState } from "@/features/games/helpers";
import { publishGameEvent } from "@/lib/realtime/game-events";
import { draftUpdateSchema } from "@/lib/validations/games";

export async function POST(
  req: Request,
  ctx: RouteContext<"/api/games/[gameId]/draft">,
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { gameId } = await ctx.params;
  const body = await req.json().catch(() => null);
  const parsed = draftUpdateSchema.safeParse(body);

  if (!parsed.success) {
    return Response.json({ error: "Invalid payload" }, { status: 400 });
  }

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
    },
  });

  if (!game) {
    return Response.json({ error: "Game not found" }, { status: 404 });
  }

  const participant = game.participants.find(
    (p) => p.userId === session.user.id && p.status === "ACCEPTED",
  );

  if (!participant) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  const settings = game.settingsJson as { playType?: "LOCAL" | "REMOTE" } | null;
  const playType = settings?.playType ?? "REMOTE";
  if (playType !== "REMOTE") {
    return Response.json({ ok: true });
  }

  if (game.status !== "ACTIVE") {
    return Response.json({ ok: true });
  }

  const state = replayState(game, game.participants, game.turns);
  const currentPlayerId =
    state.mode === "X01"
      ? state.players[state.currentPlayerIndex]?.playerId
      : state.mode === "CRICKET"
        ? state.players[state.currentPlayerIndex]?.playerId
        : state.players[state.currentPlayerIndex]?.playerId;

  if (currentPlayerId !== session.user.id) {
    return Response.json({ error: "Not active player" }, { status: 403 });
  }

  publishGameEvent({
    type: "draft_update",
    gameId,
    timestamp: Date.now(),
    payload: {
      playerId: session.user.id,
      darts: parsed.data.darts,
    },
  });

  return Response.json({ ok: true });
}
