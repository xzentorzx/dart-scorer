export type Multiplier = 1 | 2 | 3;

export type DartInput = {
  value: number;
  multiplier: Multiplier;
};

export type ThrowValidationResult =
  | { ok: true; score: number }
  | { ok: false; reason: string };

export type OutRule = "SINGLE_OUT" | "DOUBLE_OUT";

export type X01Settings = {
  startScore: 101 | 201 | 301 | 501 | 701 | 901 | 1001;
  outRule: OutRule;
};

export type CricketVariant = "STANDARD" | "NO_SCORE" | "CUT_THROAT";

export type CricketSettings = {
  variant: CricketVariant;
};

export type AroundClockSettings = {
  bullFinish: boolean;
};

export type GameMode = "X01" | "CRICKET" | "AROUND_THE_CLOCK";

export type ModeStatus = "ACTIVE" | "FINISHED";

export type TurnEvent = {
  message: string;
  bust?: boolean;
  finished?: boolean;
};
