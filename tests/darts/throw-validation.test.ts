import { describe, expect, it } from "vitest";

import { validateThrow } from "@/lib/darts/engine/throw-validation";

describe("throw validation", () => {
  it("accepts legal values and multipliers", () => {
    expect(validateThrow({ value: 20, multiplier: 3 })).toEqual({ ok: true, score: 60 });
    expect(validateThrow({ value: 25, multiplier: 2 })).toEqual({ ok: true, score: 50 });
    expect(validateThrow({ value: 0, multiplier: 1 })).toEqual({ ok: true, score: 0 });
  });

  it("rejects triple bull", () => {
    const result = validateThrow({ value: 25, multiplier: 3 });
    expect(result.ok).toBe(false);
  });
});
