import { validateThrow } from "@/lib/darts/engine/throw-validation";
import type { CricketSettings, DartInput, TurnEvent } from "@/lib/darts/engine/types";

const TARGETS = [20, 19, 18, 17, 16, 15, 25] as const;

type Target = (typeof TARGETS)[number];

type MarksMap = Record<Target, number>;

export type CricketPlayerState = {
  playerId: string;
  marks: MarksMap;
  points: number;
};

export type CricketTurnSnapshot = {
  playerId: string;
  darts: DartInput[];
  marksGained: number;
  pointsScored: number;
};

export type CricketState = {
  mode: "CRICKET";
  settings: CricketSettings;
  players: CricketPlayerState[];
  currentPlayerIndex: number;
  status: "ACTIVE" | "FINISHED";
  winnerId?: string;
  turnHistory: CricketTurnSnapshot[];
  lastEvent?: TurnEvent;
};

function emptyMarks(): MarksMap {
  return { 15: 0, 16: 0, 17: 0, 18: 0, 19: 0, 20: 0, 25: 0 };
}

export function createCricketState(playerIds: string[], settings: CricketSettings): CricketState {
  return {
    mode: "CRICKET",
    settings,
    players: playerIds.map((playerId) => ({
      playerId,
      marks: emptyMarks(),
      points: 0,
    })),
    currentPlayerIndex: 0,
    status: "ACTIVE",
    turnHistory: [],
  };
}

function marksFromDart(dart: DartInput): number {
  if (dart.value === 25) {
    return dart.multiplier === 2 ? 2 : 1;
  }
  return dart.multiplier;
}

export function applyCricketTurn(state: CricketState, darts: DartInput[]): CricketState {
  if (state.status === "FINISHED") {
    return { ...state, lastEvent: { message: "Game already finished." } };
  }

  if (darts.length === 0 || darts.length > 3) {
    return { ...state, lastEvent: { message: "Turn must include 1 to 3 darts." } };
  }

  const players = structuredClone(state.players) as CricketPlayerState[];
  const player = players[state.currentPlayerIndex];
  if (!player) {
    return { ...state, lastEvent: { message: "Invalid current player." } };
  }

  let marksGained = 0;
  let pointsScored = 0;

  for (const dart of darts) {
    const validation = validateThrow(dart);
    if (!validation.ok) {
      return { ...state, lastEvent: { message: validation.reason } };
    }

    if (!TARGETS.includes(dart.value as Target)) {
      continue;
    }

    const target = dart.value as Target;
    let marksToApply = marksFromDart(dart);

    while (marksToApply > 0) {
      if (player.marks[target] < 3) {
        player.marks[target] += 1;
        marksGained += 1;
      } else if (state.settings.variant !== "NO_SCORE") {
        const targetOpenOpponents = players.filter(
          (p) => p.playerId !== player.playerId && p.marks[target] < 3,
        );

        if (targetOpenOpponents.length > 0) {
          if (state.settings.variant === "CUT_THROAT") {
            for (const opponent of targetOpenOpponents) {
              opponent.points += target;
            }
          } else {
            player.points += target;
          }

          pointsScored += target;
        }
      }

      marksToApply -= 1;
    }
  }

  const snapshot: CricketTurnSnapshot = {
    playerId: player.playerId,
    darts,
    marksGained,
    pointsScored,
  };

  const winner = players.find((candidate) => {
    const closedAll = TARGETS.every((target) => candidate.marks[target] >= 3);
    if (!closedAll) {
      return false;
    }

    if (state.settings.variant === "NO_SCORE") {
      return true;
    }

    return players.every((other) => other.playerId === candidate.playerId || candidate.points >= other.points);
  });

  return {
    ...state,
    players,
    currentPlayerIndex: winner ? state.currentPlayerIndex : (state.currentPlayerIndex + 1) % state.players.length,
    status: winner ? "FINISHED" : "ACTIVE",
    winnerId: winner?.playerId,
    turnHistory: [...state.turnHistory, snapshot],
    lastEvent: winner ? { message: "Cricket complete.", finished: true } : { message: "Turn recorded." },
  };
}

export function undoCricketLastTurn(state: CricketState): CricketState {
  const previousTurns = state.turnHistory.slice(0, -1);
  if (previousTurns.length === state.turnHistory.length) {
    return { ...state, lastEvent: { message: "No turn to undo." } };
  }

  const reset = createCricketState(
    state.players.map((player) => player.playerId),
    state.settings,
  );

  let replayed: CricketState = reset;
  for (const turn of previousTurns) {
    replayed = applyCricketTurn(replayed, turn.darts);
  }

  return {
    ...replayed,
    lastEvent: { message: "Last turn undone." },
  };
}
