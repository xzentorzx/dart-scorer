import type { Game, GameMode, GameParticipant, Turn, DartThrow } from "@prisma/client";

import { applyTurn, createGameState, type AnyModeState, type GameSettingsInput } from "@/lib/darts/engine";

export type TurnWithDarts = Turn & { darts: DartThrow[] };

export function parseSettings(game: Pick<Game, "mode" | "settingsJson">): GameSettingsInput {
  if (game.mode === "X01") {
    const settings = game.settingsJson as { startScore: 101 | 201 | 301 | 501 | 701 | 901 | 1001; outRule: "SINGLE_OUT" | "DOUBLE_OUT" };
    return {
      mode: "X01",
      startScore: settings.startScore,
      outRule: settings.outRule,
    };
  }

  if (game.mode === "CRICKET") {
    const settings = game.settingsJson as { variant: "STANDARD" | "NO_SCORE" | "CUT_THROAT" };
    return {
      mode: "CRICKET",
      variant: settings.variant,
    };
  }

  const settings = game.settingsJson as { bullFinish: boolean };
  return {
    mode: "AROUND_THE_CLOCK",
    bullFinish: settings.bullFinish,
  };
}

export function getPlayType(game: Pick<Game, "settingsJson">): "LOCAL" | "REMOTE" {
  const settings = game.settingsJson as { playType?: "LOCAL" | "REMOTE" } | null;
  return settings?.playType ?? "REMOTE";
}

export function replayState(
  game: Pick<Game, "mode" | "settingsJson">,
  participants: Pick<GameParticipant, "userId" | "order" | "status">[],
  turns: TurnWithDarts[],
): AnyModeState {
  const playerIds = participants
    .filter((p) => p.status === "ACCEPTED")
    .sort((a, b) => a.order - b.order)
    .map((p) => p.userId);

  const settings = parseSettings(game);
  let state = createGameState(playerIds, settings);

  for (const turn of turns.sort((a, b) => a.turnNumber - b.turnNumber)) {
    state = applyTurn(game.mode as GameMode, state, turn.darts.map((dart) => ({ value: dart.value, multiplier: dart.multiplier as 1 | 2 | 3 })));
  }

  return state;
}
