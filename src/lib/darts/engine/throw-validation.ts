import type { DartInput, ThrowValidationResult } from "@/lib/darts/engine/types";

export function validateThrow(input: DartInput): ThrowValidationResult {
  const { value, multiplier } = input;

  if (![1, 2, 3].includes(multiplier)) {
    return { ok: false, reason: "Multiplier must be 1, 2, or 3." };
  }

  if (value === 0) {
    return { ok: true, score: 0 };
  }

  if (value === 25) {
    if (multiplier === 3) {
      return { ok: false, reason: "Triple bull is invalid." };
    }
    return { ok: true, score: multiplier === 2 ? 50 : 25 };
  }

  if (value < 1 || value > 20) {
    return { ok: false, reason: "Value must be 0, 1..20, or 25." };
  }

  return { ok: true, score: value * multiplier };
}
