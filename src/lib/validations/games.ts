import { z } from "zod";

export const createGameSchema = z.discriminatedUnion("mode", [
  z.object({
    mode: z.literal("X01"),
    playType: z.enum(["LOCAL", "REMOTE"]),
    startScore: z.enum(["101", "201", "301", "501", "701", "901", "1001"]),
    outRule: z.enum(["SINGLE_OUT", "DOUBLE_OUT"]),
    playerOrder: z.string().min(1),
  }),
  z.object({
    mode: z.literal("CRICKET"),
    playType: z.enum(["LOCAL", "REMOTE"]),
    variant: z.enum(["STANDARD", "NO_SCORE", "CUT_THROAT"]),
    playerOrder: z.string().min(1),
  }),
  z.object({
    mode: z.literal("AROUND_THE_CLOCK"),
    playType: z.enum(["LOCAL", "REMOTE"]),
    bullFinish: z.enum(["true", "false"]),
    playerOrder: z.string().min(1),
  }),
]);

export const dartSchema = z.object({
  value: z.number().int().min(0).max(25),
  multiplier: z.union([z.literal(1), z.literal(2), z.literal(3)]),
});

export const submitTurnSchema = z.object({
  gameId: z.string().min(1),
  darts: z.array(dartSchema).min(1).max(3),
});

export const draftUpdateSchema = z.object({
  darts: z.array(dartSchema).max(3),
});
