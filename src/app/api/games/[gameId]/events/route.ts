import { getServerSession } from "next-auth";

import { authOptions } from "@/lib/auth/auth-options";
import { db } from "@/lib/db";
import { subscribeToGame, type GameRealtimeEvent } from "@/lib/realtime/game-events";

export const dynamic = "force-dynamic";

const encoder = new TextEncoder();

function encodeEvent(event: GameRealtimeEvent): Uint8Array {
  return encoder.encode(`event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`);
}

export async function GET(
  req: Request,
  ctx: RouteContext<"/api/games/[gameId]/events">,
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return new Response("Unauthorized", { status: 401 });
  }

  const { gameId } = await ctx.params;

  const participant = await db.gameParticipant.findFirst({
    where: {
      gameId,
      userId: session.user.id,
    },
    select: { id: true },
  });

  if (!participant) {
    return new Response("Forbidden", { status: 403 });
  }

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(encoder.encode(`event: connected\ndata: {"gameId":"${gameId}"}\n\n`));

      const unsubscribe = subscribeToGame(gameId, (event) => {
        controller.enqueue(encodeEvent(event));
      });

      const heartbeat = setInterval(() => {
        controller.enqueue(encoder.encode(`: heartbeat\n\n`));
      }, 15000);

      req.signal.addEventListener("abort", () => {
        clearInterval(heartbeat);
        unsubscribe();
        controller.close();
      });
    },
    cancel() {
      // handled in abort listener
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
