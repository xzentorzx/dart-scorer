import type { DartInput, GameMode } from "@/lib/darts/engine/types";
import {
  applyX01Turn,
  createX01State,
  undoX01LastTurn,
  type X01State,
} from "@/lib/darts/modes/x01";
import {
  applyCricketTurn,
  createCricketState,
  undoCricketLastTurn,
  type CricketState,
} from "@/lib/darts/modes/cricket";
import {
  applyAroundClockTurn,
  createAroundClockState,
  undoAroundClockLastTurn,
  type AroundClockState,
} from "@/lib/darts/modes/around-the-clock";

export type AnyModeState = X01State | CricketState | AroundClockState;

export type GameSettingsInput =
  | { mode: "X01"; startScore: 101 | 201 | 301 | 501 | 701 | 901 | 1001; outRule: "SINGLE_OUT" | "DOUBLE_OUT" }
  | { mode: "CRICKET"; variant: "STANDARD" | "NO_SCORE" | "CUT_THROAT" }
  | { mode: "AROUND_THE_CLOCK"; bullFinish: boolean };

export function createGameState(playerIds: string[], settings: GameSettingsInput): AnyModeState {
  if (settings.mode === "X01") {
    return createX01State(playerIds, { startScore: settings.startScore, outRule: settings.outRule });
  }

  if (settings.mode === "CRICKET") {
    return createCricketState(playerIds, { variant: settings.variant });
  }

  return createAroundClockState(playerIds, { bullFinish: settings.bullFinish });
}

export function applyTurn(mode: GameMode, state: AnyModeState, darts: DartInput[]): AnyModeState {
  if (mode === "X01" && state.mode === "X01") {
    return applyX01Turn(state, darts);
  }

  if (mode === "CRICKET" && state.mode === "CRICKET") {
    return applyCricketTurn(state, darts);
  }

  if (mode === "AROUND_THE_CLOCK" && state.mode === "AROUND_THE_CLOCK") {
    return applyAroundClockTurn(state, darts);
  }

  throw new Error("State mode mismatch.");
}

export function undoLastTurn(mode: GameMode, state: AnyModeState): AnyModeState {
  if (mode === "X01" && state.mode === "X01") {
    return undoX01LastTurn(state);
  }

  if (mode === "CRICKET" && state.mode === "CRICKET") {
    return undoCricketLastTurn(state);
  }

  if (mode === "AROUND_THE_CLOCK" && state.mode === "AROUND_THE_CLOCK") {
    return undoAroundClockLastTurn(state);
  }

  throw new Error("State mode mismatch.");
}
