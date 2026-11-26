import { NextResponse } from "next/server";
import { errorJson, parseBody } from "@/lib/api/http";
import { withAuth } from "@/lib/api/with-auth";
import { createPartner, listPartners } from "@/lib/compat/partners";
import { partnerInputSchema } from "@/lib/shared/compat";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = withAuth(async ({ user }) => {
  const rows = await listPartners(user.id);
  return NextResponse.json({ partners: rows });
});

export const POST = withAuth(async ({ request, user }) => {
  const parsed = await parseBody(request, partnerInputSchema);
  if (!parsed.ok) return parsed.response;
  const created = await createPartner(user.id, parsed.data);
  if (created === "limit") {
    return errorJson("limit", "Only five partners can be saved.", 409);
  }
  return NextResponse.json(created, { status: 201 });
});
