import { z } from "zod";

export const signUpSchema = z.object({
  email: z.email().transform((value) => value.toLowerCase()),
  password: z.string().min(8),
  displayName: z.string().min(2).max(40),
  handle: z
    .string()
    .min(3)
    .max(20)
    .regex(/^[a-z0-9_]+$/i)
    .transform((value) => value.toLowerCase()),
  bio: z.string().max(160).optional().default(""),
});

export const signInSchema = z.object({
  email: z.email().transform((value) => value.toLowerCase()),
  password: z.string().min(1),
});
