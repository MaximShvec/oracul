import { z } from "zod";
import { birthDateSchema, characterIdSchema } from "./profile";

export const PARTNER_LIMIT = 5;

/** Совместимость стоит 10 velas, когда лимиты включены. Пока spend только считает вызов. */
export const COMPAT_COST = 10;

const clockTime = z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/);

const partnerShape = {
  name: z.string().trim().min(1).max(80),
  birthDate: birthDateSchema,
  birthTime: clockTime.nullable().optional(),
  birthLat: z.number().gte(-90).lte(90).nullable().optional(),
  birthLon: z.number().gte(-180).lte(180).nullable().optional(),
  birthTz: z.string().trim().min(1).max(80).nullable().optional(),
};

function placeIsComplete(
  value: {
    birthLat?: number | null;
    birthLon?: number | null;
    birthTz?: string | null;
  },
  ctx: z.RefinementCtx,
) {
  const present = [value.birthLat, value.birthLon, value.birthTz].filter(
    (piece) => piece !== undefined && piece !== null,
  ).length;
  if (present !== 0 && present !== 3) {
    ctx.addIssue({ code: "custom", path: ["birthLat"], message: "place" });
  }
}

export const partnerInputSchema = z.object(partnerShape).superRefine(placeIsComplete);
export const partnerPatchSchema = z.object(partnerShape).partial().superRefine(placeIsComplete);

export type PartnerInput = z.infer<typeof partnerInputSchema>;
export type PartnerPatch = z.infer<typeof partnerPatchSchema>;

export const compatRequestSchema = z.object({
  partnerId: z.uuid(),
  characterId: characterIdSchema.optional(),
});

export type PartnerView = {
  id: string;
  name: string;
  birthDate: string;
  birthTime: string | null;
  birthLat: number | null;
  birthLon: number | null;
  birthTz: string | null;
};

export type SynastryAspectView = {
  userBody: string;
  partnerBody: string;
  type: "conjunction" | "sextile" | "square" | "trine" | "opposition";
  orb: number;
};

export type SynastryView = {
  score: number;
  userSign: string;
  partnerSign: string;
  userName: string;
  partnerName: string;
  aspects: SynastryAspectView[];
};
