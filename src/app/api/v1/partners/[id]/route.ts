import { NextResponse } from "next/server";
import { errorJson, parseBody } from "@/lib/api/http";
import { withAuth } from "@/lib/api/with-auth";
import { deletePartner, updatePartner } from "@/lib/compat/partners";
import { partnerPatchSchema } from "@/lib/shared/compat";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function validId(id: string): boolean {
  return /^[0-9a-f-]{36}$/i.test(id);
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  if (!validId(id)) return errorJson("invalid_id", "Unknown partner.", 400);
  return withAuth(async ({ user }) => {
    const parsed = await parseBody(request, partnerPatchSchema);
    if (!parsed.ok) return parsed.response;
    const updated = await updatePartner(user.id, id, parsed.data);
    if (!updated) return errorJson("not_found", "Unknown partner.", 404);
    return NextResponse.json(updated);
  })(request);
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  if (!validId(id)) return errorJson("invalid_id", "Unknown partner.", 400);
  return withAuth(async ({ user }) => {
    const removed = await deletePartner(user.id, id);
    if (!removed) return errorJson("not_found", "Unknown partner.", 404);
    return NextResponse.json({ ok: true });
  })(request);
}
