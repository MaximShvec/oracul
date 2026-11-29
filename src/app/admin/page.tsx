import { redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { BarChart, Breakdown } from "@/components/admin/charts";
import { currentAdmin } from "@/lib/admin/auth";
import { parseRange } from "@/lib/admin/range";
import { loadAdminStats } from "@/lib/admin/stats";

export const dynamic = "force-dynamic";

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string }>;
}) {
  const admin = await currentAdmin();
  if (!admin) redirect("/admin/login");

  const t = await getTranslations("admin");
  const locale = await getLocale();
  const query = await searchParams;
  const range = parseRange(query.from, query.to);
  const stats = await loadAdminStats(range);

  const usd = (value: number) =>
    new Intl.NumberFormat(locale, {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: value < 1 ? 3 : 2,
      maximumFractionDigits: value < 1 ? 4 : 2,
    }).format(value);
  const int = (value: number) => new Intl.NumberFormat(locale).format(Math.round(value));
  const percent = (value: number) =>
    new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 1 }).format(
      value,
    );
  const short = (date: string) => date.slice(5);

  const cards: { label: string; value: string; hint?: string }[] = [
    {
      label: t("costPerActiveDay"),
      value: usd(stats.totals.costPerActiveUserDayUsd),
      hint: t("costPerActiveDayHint"),
    },
    { label: t("costTotal"), value: usd(stats.totals.costUsd) },
    { label: t("costPerUser"), value: usd(stats.totals.costPerUniqueUserUsd) },
    { label: t("activeUsers"), value: int(stats.totals.uniqueActiveUsers) },
    { label: t("newUsers"), value: int(stats.totals.newUsers) },
    { label: t("messages"), value: int(stats.totals.messages) },
    {
      label: t("pwaShare"),
      value: percent(stats.pwa.share),
      hint: `${int(stats.pwa.installed)} / ${int(stats.pwa.users)}`,
    },
    {
      label: t("messagesMedian"),
      value: stats.messagesPerUserDay.median.toFixed(1),
      hint: t("messagesSample", { count: stats.messagesPerUserDay.sampleSize }),
    },
    { label: t("messagesP90"), value: stats.messagesPerUserDay.p90.toFixed(1) },
  ];

  const points = (pick: (day: (typeof stats.days)[number]) => number) =>
    stats.days.map((day) => ({ label: short(day.date), value: pick(day) }));

  return (
    <main>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl text-gold">{t("title")}</h1>
          <p className="mt-1 text-sm text-candle/80">
            {t("signedIn", { email: admin.email })} · {t("period", range)} · UTC
          </p>
        </div>
        <form method="get" className="flex flex-wrap items-end gap-2 text-sm text-candle">
          <label className="flex flex-col gap-1">
            {t("from")}
            <input
              type="date"
              name="from"
              defaultValue={range.from}
              className="min-h-11 rounded-control border border-gold/30 bg-transparent px-2"
            />
          </label>
          <label className="flex flex-col gap-1">
            {t("to")}
            <input
              type="date"
              name="to"
              defaultValue={range.to}
              className="min-h-11 rounded-control border border-gold/30 bg-transparent px-2"
            />
          </label>
          <button
            type="submit"
            className="min-h-11 rounded-full border border-gold/40 px-4 text-gold"
          >
            {t("apply")}
          </button>
        </form>
      </header>

      <section className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-3">
        {cards.map((card) => (
          <div key={card.label} className="rounded-control border border-gold/20 p-4">
            <p className="text-sm text-candle">{card.label}</p>
            <p className="mt-1 font-display text-2xl text-gold">{card.value}</p>
            {card.hint ? (
              <p className="mt-1 text-xs text-candle/70">{card.hint}</p>
            ) : null}
          </div>
        ))}
      </section>

      <section className="mt-6 grid gap-4 md:grid-cols-2">
        <BarChart
          title={t("chartCostPerActive")}
          points={points((day) => day.costPerActiveUsd)}
          format={usd}
        />
        <BarChart
          title={t("chartCost")}
          points={points((day) => day.costUsd)}
          format={usd}
        />
        <BarChart title={t("chartDau")} points={points((day) => day.dau)} format={int} />
        <BarChart
          title={t("chartNew")}
          points={points((day) => day.newUsers)}
          format={int}
        />
      </section>

      <section className="mt-6 grid gap-4 md:grid-cols-2">
        <Breakdown
          title={t("byModel")}
          rows={stats.costByModel.map((row) => ({ key: row.key, value: row.costUsd }))}
          format={usd}
          empty={t("empty")}
        />
        <Breakdown
          title={t("byMode")}
          rows={stats.costByMode.map((row) => ({ key: row.key, value: row.costUsd }))}
          format={usd}
          empty={t("empty")}
        />
        <Breakdown
          title={t("limits")}
          rows={stats.limits.map((row) => ({ key: row.kind, value: row.count }))}
          format={int}
          empty={t("empty")}
        />
        <Breakdown
          title={t("safety")}
          rows={stats.safety.map((row) => ({ key: row.category, value: row.count }))}
          format={int}
          empty={t("empty")}
        />
      </section>
    </main>
  );
}
