import { notFound } from "next/navigation";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";

export default async function GameSummaryPage({ params }: { params: Promise<{ gameId: string }> }) {
  const me = await requireUser();
  const { gameId } = await params;

  const game = await db.game.findUnique({
    where: { id: gameId },
    include: {
      participants: {
        include: { user: true },
      },
      turns: {
        include: {
          player: true,
          darts: {
            orderBy: { dartIndex: "asc" },
          },
        },
        orderBy: { turnNumber: "asc" },
      },
    },
  });

  if (!game || !game.participants.some((p) => p.userId === me.id)) {
    notFound();
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            Match summary <Badge>{game.mode}</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <p className="text-sm text-muted-foreground">Status: {game.status}</p>
          <p className="text-sm text-muted-foreground">
            Created: {new Date(game.createdAt).toLocaleString()}
          </p>
          {game.completedAt && (
            <p className="text-sm text-muted-foreground">
              Completed: {new Date(game.completedAt).toLocaleString()}
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Turns</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          {game.turns.map((turn) => (
            <div key={turn.id} className="rounded border p-2">
              <p className="font-medium">
                Turn {turn.turnNumber} - {turn.player.displayName}
              </p>
              <p className="text-muted-foreground">
                Darts: {turn.darts.map((dart) => `${dart.multiplier}x${dart.value}`).join(", ")}
              </p>
              <p className="text-muted-foreground">
                Total: {turn.totalScore} {turn.busted ? "(BUST)" : ""} {turn.checkoutSuccess ? "(CHECKOUT)" : ""}
              </p>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
