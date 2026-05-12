import { validateThrow } from "@/lib/darts/engine/throw-validation";
import type { DartInput, OutRule, TurnEvent, X01Settings } from "@/lib/darts/engine/types";

export type X01PlayerState = {
  playerId: string;
  remaining: number;
};

export type X01TurnSnapshot = {
  playerId: string;
  startRemaining: number;
  endRemaining: number;
  darts: DartInput[];
  total: number;
  bust: boolean;
  checkoutSuccess: boolean;
  checkoutAttempt: boolean;
  checkoutValue?: number;
};

export type X01State = {
  mode: "X01";
  settings: X01Settings;
  players: X01PlayerState[];
  currentPlayerIndex: number;
  status: "ACTIVE" | "FINISHED";
  winnerId?: string;
  currentTurn: {
    playerId: string;
    startRemaining: number;
    darts: DartInput[];
  } | null;
  turnHistory: X01TurnSnapshot[];
  lastEvent?: TurnEvent;
};

export function createX01State(playerIds: string[], settings: X01Settings): X01State {
  return {
    mode: "X01",
    settings,
    players: playerIds.map((playerId) => ({ playerId, remaining: settings.startScore })),
    currentPlayerIndex: 0,
    status: "ACTIVE",
    currentTurn: null,
    turnHistory: [],
  };
}

function canCheckout(outRule: OutRule, dart: DartInput, remainingAfter: number): boolean {
  if (remainingAfter !== 0) {
    return false;
  }

  if (outRule === "SINGLE_OUT") {
    return true;
  }

  return dart.multiplier === 2;
}

export function applyX01Turn(state: X01State, darts: DartInput[]): X01State {
  if (state.status === "FINISHED") {
    return { ...state, lastEvent: { message: "Game already finished." } };
  }

  if (darts.length === 0 || darts.length > 3) {
    return { ...state, lastEvent: { message: "Turn must include 1 to 3 darts." } };
  }

  const current = state.players[state.currentPlayerIndex];
  if (!current) {
    return { ...state, lastEvent: { message: "Invalid current player." } };
  }

  const startRemaining = current.remaining;
  let remaining = startRemaining;
  let total = 0;
  let checkoutAttempt = false;
  let checkoutSuccess = false;
  let checkoutValue: number | undefined;

  for (let i = 0; i < darts.length; i += 1) {
    const dart = darts[i];
    const validation = validateThrow(dart);

    if (!validation.ok) {
      return { ...state, lastEvent: { message: validation.reason } };
    }

    const score = validation.score;
    const after = remaining - score;

    if (after < 0) {
      const bustSnapshot: X01TurnSnapshot = {
        playerId: current.playerId,
        startRemaining,
        endRemaining: startRemaining,
        darts: darts.slice(0, i + 1),
        total: 0,
        bust: true,
        checkoutAttempt,
        checkoutSuccess: false,
      };

      return finishX01Turn(state, bustSnapshot, {
        message: "Bust: score reverted to start of turn.",
        bust: true,
      });
    }

    if (after === 0) {
      checkoutAttempt = true;
      if (!canCheckout(state.settings.outRule, dart, after)) {
        const bustSnapshot: X01TurnSnapshot = {
          playerId: current.playerId,
          startRemaining,
          endRemaining: startRemaining,
          darts: darts.slice(0, i + 1),
          total: 0,
          bust: true,
          checkoutAttempt: true,
          checkoutSuccess: false,
        };

        return finishX01Turn(state, bustSnapshot, {
          message: "Bust: checkout did not satisfy out rule.",
          bust: true,
        });
      }

      total += score;
      remaining = after;
      checkoutSuccess = true;
      checkoutValue = total;

      const winningSnapshot: X01TurnSnapshot = {
        playerId: current.playerId,
        startRemaining,
        endRemaining: 0,
        darts: darts.slice(0, i + 1),
        total,
        bust: false,
        checkoutAttempt,
        checkoutSuccess,
        checkoutValue,
      };

      return finishX01Turn(state, winningSnapshot, {
        message: "Checkout complete.",
        finished: true,
      });
    }

    total += score;
    remaining = after;
  }

  const snapshot: X01TurnSnapshot = {
    playerId: current.playerId,
    startRemaining,
    endRemaining: remaining,
    darts,
    total,
    bust: false,
    checkoutAttempt,
    checkoutSuccess,
    checkoutValue,
  };

  return finishX01Turn(state, snapshot, { message: "Turn recorded." });
}

function finishX01Turn(state: X01State, snapshot: X01TurnSnapshot, event: TurnEvent): X01State {
  const players = state.players.map((player) => {
    if (player.playerId !== snapshot.playerId) {
      return player;
    }

    return {
      ...player,
      remaining: snapshot.bust ? snapshot.startRemaining : snapshot.endRemaining,
    };
  });

  const currentPlayerIndex = snapshot.checkoutSuccess
    ? state.currentPlayerIndex
    : (state.currentPlayerIndex + 1) % state.players.length;

  return {
    ...state,
    players,
    currentPlayerIndex,
    status: snapshot.checkoutSuccess ? "FINISHED" : "ACTIVE",
    winnerId: snapshot.checkoutSuccess ? snapshot.playerId : undefined,
    currentTurn: null,
    turnHistory: [...state.turnHistory, snapshot],
    lastEvent: event,
  };
}

export function undoX01LastTurn(state: X01State): X01State {
  const last = state.turnHistory[state.turnHistory.length - 1];
  if (!last) {
    return { ...state, lastEvent: { message: "No turn to undo." } };
  }

  const turnHistory = state.turnHistory.slice(0, -1);

  const players = state.players.map((player) => {
    if (player.playerId !== last.playerId) {
      return player;
    }

    return {
      ...player,
      remaining: last.startRemaining,
    };
  });

  const currentPlayerIndex = state.players.findIndex((player) => player.playerId === last.playerId);

  return {
    ...state,
    players,
    currentPlayerIndex: currentPlayerIndex >= 0 ? currentPlayerIndex : 0,
    status: "ACTIVE",
    winnerId: undefined,
    turnHistory,
    lastEvent: { message: "Last turn undone." },
  };
}
