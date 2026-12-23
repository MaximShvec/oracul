import { NextResponse } from "next/server";
import { withAuth } from "@/lib/api/with-auth";
import { billing } from "@/lib/billing";
import { ownedReadings } from "@/lib/natal/owned";
import type { WalletView } from "@/lib/shared/velas";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = withAuth(async ({ user }) => {
  const wallet = await billing.wallet(user.id);
  if (!wallet.enabled) return NextResponse.json(wallet);
  const view: WalletView = { ...wallet, owned: await ownedReadings(user.id) };
  return NextResponse.json(view);
});
