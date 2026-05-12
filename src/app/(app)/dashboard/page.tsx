import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";

const comingSoonModes = [
  {
    name: "Shanghai",
    rules:
      "Score on each round target number; hit single + double + triple in one turn for instant win.",
  },
  {
    name: "Halve-It",
    rules: "Hit required round target or total score is halved.",
  },
  {
    name: "Killer",
    rules: "Claim a number, activate it, then attack opponents' lives until one remains.",
  },
  {
    name: "Baseball",
    rules: "Nine innings on numbers 1-9; singles, doubles, triples score runs.",
  },
  {
    name: "Sudden Death",
    rules: "Lowest score each round is eliminated until one player remains.",
  },
  {
    name: "Football",
    rules: "Hit bull for possession, then score goals by hitting doubles.",
  },
  {
    name: "English Cricket",
    rules: "Batting and bowling style darts game inspired by cricket innings.",
  },
  {
    name: "Chase the Dragon",
    rules: "Hit trebles from 10 to 20 in sequence, then outer bull and bull.",
  },
  {
    name: "180 Around the Clock",
    rules: "Hit numbers in order and score singles/doubles/triples toward a 180-style total.",
  },
  {
    name: "Snooker",
    rules: "Alternate reds and colours in a dartboard adaptation of snooker.",
  },
  {
    name: "51 by 5s",
    rules:
      "Only 3-dart totals divisible by 5 score; points are total/5; first to 51 wins.",
  },
];

export default async function DashboardPage() {
  const me = await requireUser();

  const myGames = await db.gameParticipant.findMany({
    where: { userId: me.id },
    include: {
      game: {
        select: {
          id: true,
          mode: true,
          status: true,
          createdAt: true,
          completedAt: true,
        },
      },
    },
    orderBy: { game: { createdAt: "desc" } },
    take: 8,
  });

  return (
    <div className="space-y-6">
      <Card className="rounded-2xl border border-black/10 shadow-none">
        <CardHeader className="space-y-3">
          <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Scoreboard Studio</p>
          <CardTitle className="max-w-3xl text-4xl font-normal leading-[1.05] tracking-[-0.03em] md:text-6xl">
            Welcome, {me.displayName}
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          <Button asChild className="rounded-full px-6">
            <Link href="/games/new">Create game</Link>
          </Button>
          <Button asChild variant="secondary" className="rounded-full px-6">
            <Link href={`/profile/${me.handle}`}>My profile</Link>
          </Button>
          <Button asChild variant="outline" className="rounded-full px-6">
            <Link href="/inbox">Open inbox</Link>
          </Button>
        </CardContent>
      </Card>

      <Card className="rounded-2xl border border-black/10 shadow-none">
        <CardHeader>
          <CardTitle>My games</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          {myGames.length === 0 && <p className="text-muted-foreground">No games yet.</p>}
          {myGames.map((row) => (
            <div key={row.game.id} className="flex items-center justify-between rounded-xl border border-black/10 bg-muted/30 p-3">
              <div>
                <p className="font-medium">{row.game.mode}</p>
                <p className="text-muted-foreground">{new Date(row.game.createdAt).toLocaleString()}</p>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant={row.game.status === "COMPLETED" ? "secondary" : "default"}>{row.game.status}</Badge>
                <Button asChild size="sm" variant="outline" className="rounded-full">
                  <Link href={`/games/${row.game.id}`}>Open</Link>
                </Button>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card className="rounded-2xl border border-[#003c33] bg-[#003c33] text-white shadow-none">
        <CardHeader>
          <CardTitle>Mode catalog</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-2 md:grid-cols-2">
          <div className="rounded-xl border border-white/20 bg-white/5 p-3">
            <p className="font-medium">301 / 501 Single Out</p>
            <p className="text-sm text-white/75">
              Start at 301 or 501 and count down to exactly zero; any valid scoring segment can finish the leg.
            </p>
          </div>
          <div className="rounded-xl border border-white/20 bg-white/5 p-3">
            <p className="font-medium">301 / 501 Double Out</p>
            <p className="text-sm text-white/75">
              Start at 301 or 501 and count down to exactly zero; winning dart must land in a double.
            </p>
          </div>
          <div className="rounded-xl border border-white/20 bg-white/5 p-3">
            <p className="font-medium">X01</p>
            <p className="text-sm text-white/75">
              Start at chosen score and count down to exactly zero. Optional double-out.
            </p>
          </div>
          <div className="rounded-xl border border-white/20 bg-white/5 p-3">
            <p className="font-medium">Cricket</p>
            <p className="text-sm text-white/75">
              Close 20 through 15 and bull with 3 marks each. Score points on open numbers.
            </p>
          </div>
          <div className="rounded-xl border border-white/20 bg-white/5 p-3">
            <p className="font-medium">Around the Clock</p>
            <p className="text-sm text-white/75">
              Hit numbers 1 through 20 in order, optionally finishing on bull.
            </p>
          </div>
          {comingSoonModes.map((mode) => (
            <div key={mode.name} className="rounded-xl border border-white/20 bg-white/5 p-3">
              <p className="font-medium">{mode.name}</p>
              <p className="text-sm text-white/75">{mode.rules}</p>
              <Badge variant="outline" className="mt-2 border-[#ffad9b] text-[#ffad9b]">
                Coming soon
              </Badge>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
