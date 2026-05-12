import type { GameMode } from "@prisma/client";

import { db } from "@/lib/db";

export type ProfileStats = {
  gamesPlayed: number;
  wins: number;
  losses: number;
  winRate: number;
  threeDartAverage: number;
  firstNineAverage: number;
  doublesHitPct: number;
  triplesHitPct: number;
  bullHitPct: number;
  checkoutPct: number;
  highestFinish: number;
  oneEightyCount: number;
  cricketMarksPerRound: number;
  recentMatches: {
    gameId: string;
    mode: GameMode;
    completedAt: Date;
    won: boolean;
  }[];
};

function pct(hit: number, attempts: number): number {
  if (attempts === 0) {
    return 0;
  }
  return Number(((hit / attempts) * 100).toFixed(1));
}

export async function getProfileStats(userId: string): Promise<ProfileStats> {
  const participations = await db.gameParticipant.findMany({
    where: { userId, game: { status: "COMPLETED" } },
    include: {
      game: {
        select: {
          id: true,
          mode: true,
          completedAt: true,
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

  const completedGameIds = participations.map((p) => p.gameId);

  const turns = await db.turn.findMany({
    where: {
      playerId: userId,
      gameId: { in: completedGameIds },
    },
    include: {
      darts: true,
    },
  });

  let wins = 0;
  const recentMatches: ProfileStats["recentMatches"] = [];

  for (const participation of participations.slice(0, 10)) {
    const state = participation.game.stateJson as
      | { winnerId?: string }
      | null;

    const won = state?.winnerId === userId;
    if (won) {
      wins += 1;
    }

    if (participation.game.completedAt) {
      recentMatches.push({
        gameId: participation.game.id,
        mode: participation.game.mode,
        completedAt: participation.game.completedAt,
        won,
      });
    }
  }

  const gamesPlayed = participations.length;
  const losses = Math.max(0, gamesPlayed - wins);

  const x01Turns = turns.filter((turn) => turn.mode === "X01");
  const x01Darts = x01Turns.flatMap((turn) => turn.darts);
  const x01Points = x01Darts.reduce((sum, dart) => sum + dart.score, 0);

  const threeDartAverage = x01Darts.length > 0 ? Number(((x01Points / x01Darts.length) * 3).toFixed(2)) : 0;

  const firstNineDartsByGame = new Map<string, number[]>();
  for (const turn of x01Turns) {
    const current = firstNineDartsByGame.get(turn.gameId) ?? [];
    if (current.length < 9) {
      current.push(...turn.darts.map((dart) => dart.score));
      firstNineDartsByGame.set(turn.gameId, current.slice(0, 9));
    }
  }

  const firstNineTotals = [...firstNineDartsByGame.values()].map((scores) => scores.reduce((a, b) => a + b, 0));
  const firstNineAverage =
    firstNineTotals.length > 0
      ? Number((firstNineTotals.reduce((a, b) => a + b, 0) / firstNineTotals.length).toFixed(2))
      : 0;

  const allDarts = turns.flatMap((turn) => turn.darts);
  const doublesAttempts = allDarts.filter((dart) => dart.multiplier === 2).length;
  const doublesHit = doublesAttempts;
  const triplesAttempts = allDarts.filter((dart) => dart.multiplier === 3).length;
  const triplesHit = triplesAttempts;
  const bullAttempts = allDarts.filter((dart) => dart.value === 25).length;
  const bullHit = allDarts.filter((dart) => dart.value === 25 && dart.score > 0).length;

  const checkoutAttempts = x01Turns.filter((turn) => turn.checkoutAttempt).length;
  const checkoutSuccess = x01Turns.filter((turn) => turn.checkoutSuccess).length;

  const highestFinish = x01Turns.reduce((highest, turn) => {
    if (turn.checkoutSuccess && turn.checkoutValue && turn.checkoutValue > highest) {
      return turn.checkoutValue;
    }
    return highest;
  }, 0);

  const oneEightyCount = x01Turns.filter((turn) => turn.totalScore === 180).length;

  const cricketTurns = turns.filter((turn) => turn.mode === "CRICKET");
  const cricketMarks = cricketTurns.reduce((sum, turn) => sum + turn.marksGained, 0);
  const cricketMarksPerRound = cricketTurns.length ? Number((cricketMarks / cricketTurns.length).toFixed(2)) : 0;

  return {
    gamesPlayed,
    wins,
    losses,
    winRate: pct(wins, gamesPlayed),
    threeDartAverage,
    firstNineAverage,
    doublesHitPct: pct(doublesHit, doublesAttempts),
    triplesHitPct: pct(triplesHit, triplesAttempts),
    bullHitPct: pct(bullHit, bullAttempts),
    checkoutPct: pct(checkoutSuccess, checkoutAttempts),
    highestFinish,
    oneEightyCount,
    cricketMarksPerRound,
    recentMatches,
  };
}
