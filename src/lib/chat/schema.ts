import { z } from "zod";
import { MODES } from "@/lib/prompts";
import { characterIdSchema } from "@/lib/shared/profile";

export const chatStreamSchema = z.object({
  characterId: characterIdSchema,
  mode: z.enum(MODES),
  message: z.string().trim().min(1).max(1500),
  payload: z.record(z.string(), z.unknown()).optional(),
});

export type ChatStreamInput = z.infer<typeof chatStreamSchema>;
