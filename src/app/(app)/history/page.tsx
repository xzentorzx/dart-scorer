import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";

export default async function HistoryPage() {
  const me = await requireUser();

  const rows = await db.gameParticipant.findMany({
    where: {
      userId: me.id,
      game: { status: "COMPLETED" },
    },
    include: {
      game: {
        select: {
          id: true,
          mode: true,
          completedAt: true,
          participants: {
            include: { user: { select: { displayName: true } } },
          },
          stateJson: true,
        },
      },
    },
    orderBy: {
      game: {
        completedAt: "desc",
      },
    },
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Match history</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2 text-sm">
        {rows.length === 0 && <p className="text-muted-foreground">No completed games yet.</p>}
        {rows.map((row) => {
          const winnerId = (row.game.stateJson as { winnerId?: string } | null)?.winnerId;
          const won = winnerId === me.id;

          return (
            <div key={row.game.id} className="rounded border p-3">
              <div className="flex items-center justify-between">
                <p className="font-medium">{row.game.mode}</p>
                <Badge variant={won ? "default" : "secondary"}>{won ? "Win" : "Loss"}</Badge>
              </div>
              <p className="text-muted-foreground">
                Opponents: {row.game.participants.map((p) => p.user.displayName).join(", ")}
              </p>
              {row.game.completedAt && (
                <p className="text-muted-foreground">{new Date(row.game.completedAt).toLocaleString()}</p>
              )}
              <Button asChild size="sm" variant="outline" className="mt-2">
                <Link href={`/games/${row.game.id}/summary`}>Open summary</Link>
              </Button>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
