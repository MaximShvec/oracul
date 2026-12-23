import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { SIGNUP_BONUS } from "@/lib/shared/velas";
import { createTestDatabase, testDatabaseUrl } from "@/test/database";

const NORM = 15;
const morning = new Date("2026-12-23T12:00:00Z");
const nextDay = new Date("2026-12-24T12:00:00Z");

describe.skipIf(!testDatabaseUrl)("кошелёк velas на настоящем Postgres", () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let wallet: typeof import("./wallet");
  let billing: (typeof import("./index"))["billing"];
  let allowed: string;

  beforeAll(async () => {
    database = await createTestDatabase(testDatabaseUrl as string);
    allowed = await database.createUser();
    vi.stubEnv("DATABASE_URL", database.url);
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "test");
    vi.stubEnv("LIMITS_ENABLED", "true");
    vi.stubEnv("LIMITS_ALLOWLIST", allowed);
    vi.stubEnv("VELAS_DAILY", String(NORM));
    wallet = await import("./wallet");
    ({ billing } = await import("./index"));
  }, 60_000);

  afterAll(async () => {
    vi.unstubAllEnvs();
    await (globalThis as { oraculSql?: { end(): Promise<void> } }).oraculSql?.end();
    await database?.drop();
  });

  const setBalance = (id: string, balance: number) =>
    database.sql`update wallets set balance = ${balance} where user_id = ${id}`;
  const ledger = async (id: string) => {
    const [row] = await database.sql`
      select coalesce(sum(delta), 0)::int as total, count(*)::int as n
      from wallet_transactions where user_id = ${id}`;
    return row as unknown as { total: number; n: number };
  };
  const options = { dailyNorm: NORM, now: morning };

  it("в первый день даёт норму и подарок, один раз даже при параллельных запросах", async () => {
    const id = await database.createUser();
    const views = await Promise.all(
      Array.from({ length: 8 }, () => wallet.readWallet(id, options)),
    );
    expect(views.map((view) => view.balance)).toEqual(Array(8).fill(NORM + SIGNUP_BONUS));
    expect(await ledger(id)).toEqual({ total: NORM + SIGNUP_BONUS, n: 2 });
  });

  it("10 параллельных списаний при балансе 5 — ровно 5 успешных", async () => {
    const id = await database.createUser();
    await wallet.readWallet(id, options);
    await setBalance(id, 5);
    const results = await Promise.all(
      Array.from({ length: 10 }, (_, index) =>
        wallet.debit(
          id,
          { cost: 1, reason: "message", ref: `message:${id}:${index}` },
          options,
        ),
      ),
    );
    expect(results.filter((result) => result.ok)).toHaveLength(5);
    expect((await wallet.readWallet(id, options)).balance).toBe(0);
  });

  it("назавтра доводит до нормы, а не складывает", async () => {
    const id = await database.createUser();
    await wallet.readWallet(id, options);
    await setBalance(id, 4);
    expect((await wallet.readWallet(id, options)).balance).toBe(4);
    const later = { ...options, now: nextDay };
    expect((await wallet.readWallet(id, later)).balance).toBe(NORM);

    const rich = await database.createUser();
    await wallet.readWallet(rich, options);
    expect((await wallet.readWallet(rich, later)).balance).toBe(NORM + SIGNUP_BONUS);
  });

  it("день меняется в полночь по поясу пользователя", async () => {
    const id = await database.createUser("America/Sao_Paulo");
    const at = (iso: string) => ({ dailyNorm: NORM, now: new Date(iso) });
    await wallet.readWallet(id, at("2026-12-23T12:00:00Z"));
    await setBalance(id, 0);
    // 23:59 в Сан-Паулу: по UTC уже следующий день, для пользователя — ещё нет.
    const before = await wallet.readWallet(id, at("2026-12-24T02:59:00Z"));
    expect(before.balance).toBe(0);
    expect(before.resetsAt.toISOString()).toBe("2026-12-24T03:00:00.000Z");
    expect((await wallet.readWallet(id, at("2026-12-24T03:01:00Z"))).balance).toBe(NORM);
  });

  it("смена часового пояса туда и обратно не даёт вторую норму", async () => {
    const id = await database.createUser("Pacific/Kiritimati");
    await wallet.readWallet(id, options);
    await setBalance(id, 0);
    await database.sql`update profiles set timezone = 'Pacific/Pago_Pago' where id = ${id}`;
    expect((await wallet.readWallet(id, options)).balance).toBe(0);
  });

  it("повтор с тем же ref не списывает и не начисляет второй раз", async () => {
    const id = await database.createUser();
    await wallet.readWallet(id, options);
    const start = NORM + SIGNUP_BONUS;
    const charge = { cost: 3, reason: "message", ref: `tarot:${id}` };
    await wallet.debit(id, charge, options);
    expect(await wallet.debit(id, charge, options)).toEqual({
      ok: true,
      balance: start - 3,
    });
    await wallet.credit(id, 5, "ad", `ad:${id}`, options);
    expect(await wallet.credit(id, 5, "ad", `ad:${id}`, options)).toBe(start + 2);
    expect((await ledger(id)).total).toBe(start + 2);

    await setBalance(id, 0);
    expect(await wallet.canAfford(id, charge, options)).toBe(true);
    expect(await wallet.canAfford(id, { cost: 3, ref: "other" }, options)).toBe(false);
  });

  it("billing отказывает при нехватке и не трогает allowlist", async () => {
    const id = await database.createUser();
    const view = await billing.wallet(id);
    expect(view).toMatchObject({ enabled: true, balance: NORM + SIGNUP_BONUS });
    await setBalance(id, 2);
    expect(await billing.hasFunds(id, { cost: 3 })).toMatchObject({
      ok: false,
      code: "insufficient_funds",
    });
    expect(await billing.spend(id, "message", 0, { cost: 1, ref: `message:${id}` })).toBe(
      1,
    );

    expect(await billing.wallet(allowed)).toEqual({ enabled: false });
    expect(await billing.hasFunds(allowed, { cost: 100 })).toEqual({ ok: true });
    expect(
      await billing.spend(allowed, "message", 0, { cost: 1, ref: `message:${allowed}` }),
    ).toBeNull();
    expect((await ledger(allowed)).n).toBe(0);
  });

  it("LIMITS_ENABLED=false только ведёт учёт", async () => {
    vi.resetModules();
    vi.stubEnv("LIMITS_ENABLED", "false");
    const unlimited = (await import("./index")).billing;
    const id = await database.createUser();
    const charge = { cost: 10, ref: `compat:${id}` };
    expect(await unlimited.wallet(id)).toEqual({ enabled: false });
    expect(await unlimited.canSpend(id, "compat", charge)).toEqual({ ok: true });
    expect(await unlimited.spend(id, "compat", 0, charge)).toBeNull();
    expect((await ledger(id)).n).toBe(0);
    const [usage] = await database.sql`
      select compat from daily_usage where user_id = ${id}`;
    expect(usage?.compat).toBe(1);
  });
});
