import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { currentAdmin } from "@/lib/admin/auth";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ sent?: string; error?: string }>;
}) {
  if (await currentAdmin()) redirect("/admin");
  const t = await getTranslations("admin");
  const { sent, error } = await searchParams;
  return (
    <main className="mx-auto max-w-sm pt-16">
      <h1 className="font-display text-3xl text-gold">{t("loginTitle")}</h1>
      <p className="mt-3 text-base text-candle">{t("loginLead")}</p>
      <form
        method="post"
        action="/api/v1/admin/login"
        className="mt-6 flex flex-col gap-3"
      >
        <label htmlFor="email" className="text-sm text-candle">
          {t("email")}
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
          className="min-h-12 rounded-control border border-gold/30 bg-transparent px-3 text-candle"
        />
        <button
          type="submit"
          className="min-h-12 rounded-full bg-gold px-6 font-medium text-background"
        >
          {t("sendLink")}
        </button>
      </form>
      {sent ? (
        <p role="status" className="mt-4 text-base text-candle">
          {t("sent")}
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="mt-4 text-base text-candle">
          {t(
            error === "rate" ? "errorRate" : error === "link" ? "errorLink" : "errorSend",
          )}
        </p>
      ) : null}
    </main>
  );
}
