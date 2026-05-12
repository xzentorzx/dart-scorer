import { describe, expect, it } from "vitest";

import { createX01State, applyX01Turn, undoX01LastTurn } from "@/lib/darts/modes/x01";

describe("X01", () => {
  it("reverts to start of turn on bust", () => {
    const initial = createX01State(["a", "b"], { startScore: 101, outRule: "SINGLE_OUT" });
    const state = applyX01Turn(initial, [
      { value: 20, multiplier: 3 },
      { value: 20, multiplier: 3 },
    ]);

    expect(state.players[0]?.remaining).toBe(101);
    expect(state.turnHistory[0]?.bust).toBe(true);
  });

  it("allows valid checkout with single out", () => {
    let state = createX01State(["a", "b"], { startScore: 101, outRule: "SINGLE_OUT" });
    state = applyX01Turn(state, [
      { value: 20, multiplier: 3 },
      { value: 20, multiplier: 2 },
      { value: 1, multiplier: 1 },
    ]);

    expect(state.status).toBe("FINISHED");
    expect(state.winnerId).toBe("a");
  });

  it("requires double checkout in double out", () => {
    let state = createX01State(["a", "b"], { startScore: 101, outRule: "DOUBLE_OUT" });
    state = applyX01Turn(state, [
      { value: 20, multiplier: 3 },
      { value: 20, multiplier: 2 },
      { value: 1, multiplier: 1 },
    ]);

    expect(state.players[0]?.remaining).toBe(101);
    expect(state.turnHistory[0]?.bust).toBe(true);
  });

  it("undoes last turn", () => {
    let state = createX01State(["a", "b"], { startScore: 101, outRule: "SINGLE_OUT" });
    state = applyX01Turn(state, [{ value: 20, multiplier: 1 }]);
    const undone = undoX01LastTurn(state);

    expect(undone.players[0]?.remaining).toBe(101);
    expect(undone.turnHistory).toHaveLength(0);
    expect(undone.currentPlayerIndex).toBe(0);
  });
});
