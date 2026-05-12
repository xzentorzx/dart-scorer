import Link from "next/link";
import { notFound } from "next/navigation";

import { GameStateStream } from "@/components/games/game-state-stream";
import { LiveGame } from "@/components/games/live-game";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getPlayType, replayState } from "@/features/games/helpers";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";

export default async function GamePage({ params }: { params: Promise<{ gameId: string }> }) {
  const me = await requireUser();
  const { gameId } = await params;

  const game = await db.game.findUnique({
    where: { id: gameId },
    include: {
      participants: {
        include: { user: { select: { id: true, displayName: true, handle: true } } },
        orderBy: { order: "asc" },
      },
      turns: {
        include: { darts: { orderBy: { dartIndex: "asc" } } },
        orderBy: { turnNumber: "asc" },
      },
    },
  });

  if (!game) {
    notFound();
  }

  const participant = game.participants.find((p) => p.userId === me.id);
  if (!participant) {
    notFound();
  }

  const state = replayState(game, game.participants, game.turns);
  const playType = getPlayType(game);

  return (
    <div className="space-y-6">
      <GameStateStream gameId={game.id} enabled />
      <LiveGame
        gameId={game.id}
        mode={game.mode}
        meId={me.id}
        hostId={game.createdById}
        newGameHref="/games/new"
        playType={playType}
        gameStatus={game.status}
        participants={game.participants.map((p) => ({
          userId: p.user.id,
          name: p.user.displayName,
          status: p.status,
        }))}
        state={state as unknown as Record<string, unknown>}
      />

      <Card className="rounded-xl border border-black/10 shadow-none">
        <CardContent className="flex flex-wrap items-center justify-between gap-2 py-2 text-xs text-muted-foreground">
          <div className="flex flex-wrap items-center gap-2">
            <span>Match {game.id.slice(0, 8)}</span>
            <Badge className="h-5 rounded-full px-2 text-[11px]">{game.mode}</Badge>
            <Badge variant="secondary" className="h-5 rounded-full px-2 text-[11px]">
              {playType}
            </Badge>
            <Badge variant="outline" className="h-5 rounded-full border-black/15 bg-white px-2 text-[11px]">
              {game.status}
            </Badge>
          </div>
          <div className="flex items-center gap-1">
            <Button asChild size="sm" variant="ghost" className="h-6 rounded-full px-3 text-xs">
              <Link href={`/games/${game.id}/summary`}>Summary</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
