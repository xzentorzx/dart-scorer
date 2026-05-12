import { describe, expect, it } from "vitest";

import { applyCricketTurn, createCricketState } from "@/lib/darts/modes/cricket";

describe("Cricket", () => {
  it("tracks marks and points", () => {
    let state = createCricketState(["a", "b"], { variant: "STANDARD" });
    state = applyCricketTurn(state, [{ value: 20, multiplier: 3 }]);
    state = applyCricketTurn(state, [{ value: 1, multiplier: 1 }]);
    state = applyCricketTurn(state, [{ value: 20, multiplier: 1 }]);

    expect(state.players[0]?.marks[20]).toBe(3);
    expect(state.players[0]?.points).toBeGreaterThanOrEqual(20);
  });
});
