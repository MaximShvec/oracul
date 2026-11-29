import "server-only";
import { getServerEnv } from "@/lib/env.server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export function parseAdminEmails(raw: string | undefined): string[] {
  return (raw ?? "")
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
}

export function isAdminEmail(email: string | null | undefined, raw?: string): boolean {
  if (!email) return false;
  const list = parseAdminEmails(raw ?? getServerEnv().ADMIN_EMAILS);
  return list.includes(email.trim().toLowerCase());
}

/** Администратор: вошёл по почте (не анонимно), почта подтверждена и есть в ADMIN_EMAILS. */
export async function currentAdmin(): Promise<{ id: string; email: string } | null> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getUser();
  const user = data.user;
  if (error || !user || user.is_anonymous || !user.email) return null;
  if (!user.email_confirmed_at) return null;
  if (!isAdminEmail(user.email)) return null;
  return { id: user.id, email: user.email };
}
