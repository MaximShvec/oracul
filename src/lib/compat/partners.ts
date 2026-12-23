import "server-only";
import { and, asc, count, eq } from "drizzle-orm";
import { deleteCompat } from "@/lib/compat/store";
import { getDb } from "@/lib/db";
import { partners } from "@/lib/db/schema";
import {
  PARTNER_LIMIT,
  type PartnerInput,
  type PartnerPatch,
  type PartnerView,
} from "@/lib/shared/compat";

function clock(value: string | null): string | null {
  if (!value) return null;
  return value.slice(0, 5);
}

function toView(row: typeof partners.$inferSelect): PartnerView {
  return {
    id: row.id,
    name: row.name,
    birthDate: row.birthDate,
    birthTime: clock(row.birthTime),
    birthLat: row.birthLat,
    birthLon: row.birthLon,
    birthTz: row.birthTz,
  };
}

export async function listPartners(userId: string): Promise<PartnerView[]> {
  const rows = await getDb()
    .select()
    .from(partners)
    .where(eq(partners.userId, userId))
    .orderBy(asc(partners.name));
  return rows.map(toView);
}

export async function getPartner(
  userId: string,
  partnerId: string,
): Promise<PartnerView | null> {
  const rows = await getDb()
    .select()
    .from(partners)
    .where(and(eq(partners.id, partnerId), eq(partners.userId, userId)))
    .limit(1);
  const row = rows[0];
  return row ? toView(row) : null;
}

export async function createPartner(
  userId: string,
  input: PartnerInput,
): Promise<PartnerView | "limit"> {
  const db = getDb();
  const counted = await db
    .select({ n: count() })
    .from(partners)
    .where(eq(partners.userId, userId));
  if (Number(counted[0]?.n ?? 0) >= PARTNER_LIMIT) return "limit";
  const rows = await db
    .insert(partners)
    .values({
      userId,
      name: input.name,
      birthDate: input.birthDate,
      birthTime: input.birthTime ?? null,
      birthLat: input.birthLat ?? null,
      birthLon: input.birthLon ?? null,
      birthTz: input.birthTz ?? null,
    })
    .returning();
  const row = rows[0];
  if (!row) throw new Error("partner insert returned no row");
  return toView(row);
}

export async function updatePartner(
  userId: string,
  partnerId: string,
  input: PartnerPatch,
): Promise<PartnerView | null> {
  const values: Partial<typeof partners.$inferInsert> = {};
  if (input.name !== undefined) values.name = input.name;
  if (input.birthDate !== undefined) values.birthDate = input.birthDate;
  if (input.birthTime !== undefined) values.birthTime = input.birthTime;
  if (input.birthLat !== undefined) values.birthLat = input.birthLat;
  if (input.birthLon !== undefined) values.birthLon = input.birthLon;
  if (input.birthTz !== undefined) values.birthTz = input.birthTz;
  if (Object.keys(values).length === 0) return getPartner(userId, partnerId);
  const rows = await getDb()
    .update(partners)
    .set(values)
    .where(and(eq(partners.id, partnerId), eq(partners.userId, userId)))
    .returning();
  const row = rows[0];
  if (!row) return null;
  await deleteCompat(userId, partnerId);
  return toView(row);
}

export async function deletePartner(userId: string, partnerId: string): Promise<boolean> {
  const rows = await getDb()
    .delete(partners)
    .where(and(eq(partners.id, partnerId), eq(partners.userId, userId)))
    .returning({ id: partners.id });
  if (!rows[0]) return false;
  await deleteCompat(userId, partnerId);
  return true;
}
