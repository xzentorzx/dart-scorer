import { describe, expect, it } from "vitest";

import {
  applyAroundClockTurn,
  createAroundClockState,
  undoAroundClockLastTurn,
} from "@/lib/darts/modes/around-the-clock";

describe("Around the Clock", () => {
  it("advances in order", () => {
    let state = createAroundClockState(["a", "b"], { bullFinish: false });
    state = applyAroundClockTurn(state, [
      { value: 1, multiplier: 1 },
      { value: 2, multiplier: 1 },
      { value: 3, multiplier: 1 },
    ]);

    expect(state.players[0]?.progress).toBe(3);
  });

  it("undoes last turn", () => {
    let state = createAroundClockState(["a", "b"], { bullFinish: true });
    state = applyAroundClockTurn(state, [{ value: 1, multiplier: 1 }]);
    state = undoAroundClockLastTurn(state);

    expect(state.players[0]?.progress).toBe(0);
  });
});
