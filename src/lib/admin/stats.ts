import "server-only";
import { sql } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { daysIn, rangeBounds, type DateRange } from "./range";

export type DayPoint = {
  date: string;
  dau: number;
  newUsers: number;
  messages: number;
  costUsd: number;
  costPerActiveUsd: number;
};

export type AdminStats = {
  range: DateRange;
  totals: {
    activeUserDays: number;
    uniqueActiveUsers: number;
    newUsers: number;
    messages: number;
    costUsd: number;
    /** Средняя стоимость одного активного пользователя в день. */
    costPerActiveUserDayUsd: number;
    /** Средняя стоимость на уникального активного пользователя за весь период. */
    costPerUniqueUserUsd: number;
  };
  pwa: { installed: number; users: number; share: number };
  messagesPerUserDay: { median: number; p90: number; sampleSize: number };
  days: DayPoint[];
  costByModel: { key: string; costUsd: number }[];
  costByMode: { key: string; costUsd: number }[];
  limits: { kind: string; count: number }[];
  safety: { category: string; count: number }[];
};

type Rows<T> = T[];

function rows<T>(result: unknown): Rows<T> {
  return result as Rows<T>;
}

const num = (value: unknown): number => {
  const parsed = Number(value ?? 0);
  return Number.isFinite(parsed) ? parsed : 0;
};

const round = (value: number, digits = 4): number => {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
};

function day(column: ReturnType<typeof sql.raw>) {
  return sql`to_char(${column} at time zone 'UTC', 'YYYY-MM-DD')`;
}

const createdAt = sql.raw("created_at");

/** Сводка расходов и активности за диапазон дат UTC. Без текстов переписки и персональных данных. */
export async function loadAdminStats(range: DateRange): Promise<AdminStats> {
  const db = getDb();
  const { start, end } = rangeBounds(range);
  const from = start.toISOString();
  const to = end.toISOString();
  const fromDay = range.from;
  const toDay = range.to;

  // Запросы идут по очереди: параллельный конвейер через пулер Supabase зависает.
  const queries = [
    db.execute(sql`
      select date::text as day, count(*) as dau, coalesce(sum(messages), 0) as messages
      from daily_usage
      where date >= ${fromDay}::date and date <= ${toDay}::date
      group by date`),
    db.execute(sql`
      select ${day(createdAt)} as day, count(*) as users
      from profiles
      where created_at >= ${from}::timestamptz and created_at < ${to}::timestamptz
      group by 1`),
    db.execute(sql`
      select ${day(createdAt)} as day, coalesce(sum(cost_usd), 0) as cost
      from messages
      where role = 'assistant' and created_at >= ${from}::timestamptz and created_at < ${to}::timestamptz
      group by 1`),
    db.execute(sql`
      select ${day(createdAt)} as day, coalesce(sum(cost_usd), 0) as cost
      from llm_usage
      where created_at >= ${from}::timestamptz and created_at < ${to}::timestamptz
      group by 1`),
    db.execute(sql`
      select key, sum(cost) as cost from (
        select coalesce(model, 'unknown') as key, cost_usd as cost
        from messages
        where role = 'assistant' and created_at >= ${from}::timestamptz and created_at < ${to}::timestamptz
        union all
        select coalesce(model, 'unknown'), cost_usd
        from llm_usage
        where created_at >= ${from}::timestamptz and created_at < ${to}::timestamptz
      ) as costs
      where cost is not null
      group by key order by cost desc`),
    db.execute(sql`
      select key, sum(cost) as cost from (
        select coalesce(mode, 'chat') as key, cost_usd as cost
        from messages
        where role = 'assistant' and created_at >= ${from}::timestamptz and created_at < ${to}::timestamptz
        union all
        select kind, cost_usd
        from llm_usage
        where created_at >= ${from}::timestamptz and created_at < ${to}::timestamptz
      ) as costs
      where cost is not null
      group by key order by cost desc`),
    db.execute(sql`
      select
        coalesce(percentile_cont(0.5) within group (order by messages), 0) as median,
        coalesce(percentile_cont(0.9) within group (order by messages), 0) as p90,
        count(*) as n
      from daily_usage
      where messages > 0 and date >= ${fromDay}::date and date <= ${toDay}::date`),
    db.execute(sql`
      select count(distinct user_id) as users
      from daily_usage
      where date >= ${fromDay}::date and date <= ${toDay}::date`),
    db.execute(sql`
      select count(*) as users, count(pwa_installed_at) as installed
      from profiles
      where onboarding_completed`),
    db.execute(sql`
      select kind, count(*) as n
      from limit_events
      where created_at >= ${from}::timestamptz and created_at < ${to}::timestamptz
      group by kind order by n desc`),
    db.execute(sql`
      select category, count(*) as n
      from safety_events
      where created_at >= ${from}::timestamptz and created_at < ${to}::timestamptz
      group by category order by n desc`),
  ];
  const results: unknown[] = [];
  for (const query of queries) results.push(await query);
  const [
    activity,
    signups,
    chatCost,
    otherCost,
    byModel,
    byMode,
    spread,
    unique,
    pwa,
    limits,
    safety,
  ] = results;

  const byDay = <T extends { day: string }>(list: T[]) =>
    new Map(list.map((row) => [row.day, row]));
  const activityBy = byDay(
    rows<{ day: string; dau: string; messages: string }>(activity),
  );
  const signupsBy = byDay(rows<{ day: string; users: string }>(signups));
  const chatBy = byDay(rows<{ day: string; cost: string }>(chatCost));
  const otherBy = byDay(rows<{ day: string; cost: string }>(otherCost));

  const days: DayPoint[] = daysIn(range).map((date) => {
    const dau = num(activityBy.get(date)?.dau);
    const costUsd = num(chatBy.get(date)?.cost) + num(otherBy.get(date)?.cost);
    return {
      date,
      dau,
      newUsers: num(signupsBy.get(date)?.users),
      messages: num(activityBy.get(date)?.messages),
      costUsd: round(costUsd, 6),
      costPerActiveUsd: dau > 0 ? round(costUsd / dau, 6) : 0,
    };
  });

  const activeUserDays = days.reduce((sum, point) => sum + point.dau, 0);
  const costUsd = days.reduce((sum, point) => sum + point.costUsd, 0);
  const uniqueUsers = num(rows<{ users: string }>(unique)[0]?.users);
  const spreadRow = rows<{ median: string; p90: string; n: string }>(spread)[0];
  const pwaRow = rows<{ users: string; installed: string }>(pwa)[0];
  const pwaUsers = num(pwaRow?.users);
  const pwaInstalled = num(pwaRow?.installed);

  const costRows = (list: unknown) =>
    rows<{ key: string; cost: string }>(list).map((row) => ({
      key: row.key,
      costUsd: round(num(row.cost), 6),
    }));

  return {
    range,
    totals: {
      activeUserDays,
      uniqueActiveUsers: uniqueUsers,
      newUsers: days.reduce((sum, point) => sum + point.newUsers, 0),
      messages: days.reduce((sum, point) => sum + point.messages, 0),
      costUsd: round(costUsd, 6),
      costPerActiveUserDayUsd:
        activeUserDays > 0 ? round(costUsd / activeUserDays, 6) : 0,
      costPerUniqueUserUsd: uniqueUsers > 0 ? round(costUsd / uniqueUsers, 6) : 0,
    },
    pwa: {
      installed: pwaInstalled,
      users: pwaUsers,
      share: pwaUsers > 0 ? round(pwaInstalled / pwaUsers) : 0,
    },
    messagesPerUserDay: {
      median: round(num(spreadRow?.median), 2),
      p90: round(num(spreadRow?.p90), 2),
      sampleSize: num(spreadRow?.n),
    },
    days,
    costByModel: costRows(byModel),
    costByMode: costRows(byMode),
    limits: rows<{ kind: string; n: string }>(limits).map((row) => ({
      kind: row.kind,
      count: num(row.n),
    })),
    safety: rows<{ category: string; n: string }>(safety).map((row) => ({
      category: row.category,
      count: num(row.n),
    })),
  };
}
