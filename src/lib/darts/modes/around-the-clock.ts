import { validateThrow } from "@/lib/darts/engine/throw-validation";
import type { AroundClockSettings, DartInput, TurnEvent } from "@/lib/darts/engine/types";

export type AroundClockPlayerState = {
  playerId: string;
  progress: number;
};

export type AroundClockTurnSnapshot = {
  playerId: string;
  darts: DartInput[];
  startProgress: number;
  endProgress: number;
};

export type AroundClockState = {
  mode: "AROUND_THE_CLOCK";
  settings: AroundClockSettings;
  players: AroundClockPlayerState[];
  currentPlayerIndex: number;
  status: "ACTIVE" | "FINISHED";
  winnerId?: string;
  turnHistory: AroundClockTurnSnapshot[];
  lastEvent?: TurnEvent;
};

function finalProgress(settings: AroundClockSettings): number {
  return settings.bullFinish ? 21 : 20;
}

function requiredTarget(progress: number, settings: AroundClockSettings): number {
  if (progress >= 20 && settings.bullFinish) {
    return 25;
  }

  return progress + 1;
}

export function createAroundClockState(playerIds: string[], settings: AroundClockSettings): AroundClockState {
  return {
    mode: "AROUND_THE_CLOCK",
    settings,
    players: playerIds.map((playerId) => ({ playerId, progress: 0 })),
    currentPlayerIndex: 0,
    status: "ACTIVE",
    turnHistory: [],
  };
}

export function applyAroundClockTurn(state: AroundClockState, darts: DartInput[]): AroundClockState {
  if (state.status === "FINISHED") {
    return { ...state, lastEvent: { message: "Game already finished." } };
  }

  if (darts.length === 0 || darts.length > 3) {
    return { ...state, lastEvent: { message: "Turn must include 1 to 3 darts." } };
  }

  const players = [...state.players];
  const player = players[state.currentPlayerIndex];

  if (!player) {
    return { ...state, lastEvent: { message: "Invalid current player." } };
  }

  let progress = player.progress;
  const startProgress = progress;

  for (const dart of darts) {
    const validation = validateThrow(dart);
    if (!validation.ok) {
      return { ...state, lastEvent: { message: validation.reason } };
    }

    const target = requiredTarget(progress, state.settings);
    if (dart.value === target) {
      progress += 1;
      if (progress >= finalProgress(state.settings)) {
        break;
      }
    }
  }

  players[state.currentPlayerIndex] = {
    ...player,
    progress,
  };

  const snapshot: AroundClockTurnSnapshot = {
    playerId: player.playerId,
    darts,
    startProgress,
    endProgress: progress,
  };

  const finished = progress >= finalProgress(state.settings);

  return {
    ...state,
    players,
    currentPlayerIndex: finished ? state.currentPlayerIndex : (state.currentPlayerIndex + 1) % state.players.length,
    status: finished ? "FINISHED" : "ACTIVE",
    winnerId: finished ? player.playerId : undefined,
    turnHistory: [...state.turnHistory, snapshot],
    lastEvent: finished
      ? { message: "Around the Clock complete.", finished: true }
      : { message: "Turn recorded." },
  };
}

export function undoAroundClockLastTurn(state: AroundClockState): AroundClockState {
  const previousTurns = state.turnHistory.slice(0, -1);
  if (previousTurns.length === state.turnHistory.length) {
    return { ...state, lastEvent: { message: "No turn to undo." } };
  }

  const reset = createAroundClockState(
    state.players.map((player) => player.playerId),
    state.settings,
  );

  let replayed: AroundClockState = reset;
  for (const turn of previousTurns) {
    replayed = applyAroundClockTurn(replayed, turn.darts);
  }

  return {
    ...replayed,
    lastEvent: { message: "Last turn undone." },
  };
}
