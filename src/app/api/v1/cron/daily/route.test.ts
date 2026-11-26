import { beforeEach, describe, expect, it, vi } from "vitest";

const runDailyCron = vi.fn();

vi.mock("@/lib/daily/cron", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/daily/cron")>()),
  runDailyCron,
}));

const SECRET = "test-secret-not-real";
const env: { CRON_SECRET?: string } = {};

vi.mock("@/lib/env.server", () => ({ getServerEnv: () => env }));

function call(headers: Record<string, string> = {}, query = "") {
  return import("./route").then(({ POST }) =>
    POST(
      new Request(`http://localhost/api/v1/cron/daily${query}`, {
        method: "POST",
        headers,
      }),
    ),
  );
}

describe("POST /api/v1/cron/daily", () => {
  beforeEach(() => {
    vi.resetModules();
    runDailyCron.mockReset();
    env.CRON_SECRET = SECRET;
  });

  it("не запускается без секрета в окружении", async () => {
    delete env.CRON_SECRET;
    const response = await call({ authorization: `Bearer ${SECRET}` });
    expect(response.status).toBe(503);
    expect(runDailyCron).not.toHaveBeenCalled();
  });

  it("отвечает 401 без заголовка и с чужим секретом", async () => {
    expect((await call()).status).toBe(401);
    expect((await call({ authorization: "Bearer wrong" })).status).toBe(401);
    expect(runDailyCron).not.toHaveBeenCalled();
  });

  it("запускает задачу с верным секретом", async () => {
    runDailyCron.mockResolvedValue({
      status: "done",
      date: "2026-11-26",
      created: 12,
      skipped: 0,
      failed: 0,
    });
    const response = await call(
      { authorization: `Bearer ${SECRET}` },
      "?date=2026-11-26",
    );
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ ok: true, created: 12 });
    expect(runDailyCron).toHaveBeenCalledWith(
      expect.objectContaining({ date: "2026-11-26", locale: "pt-BR" }),
    );
  });

  it("отвечает 409, если задача уже идёт, и 207 при частичной ошибке", async () => {
    runDailyCron.mockResolvedValueOnce({ status: "busy" });
    expect((await call({ authorization: `Bearer ${SECRET}` })).status).toBe(409);
    runDailyCron.mockResolvedValueOnce({
      status: "done",
      date: "2026-11-26",
      created: 10,
      skipped: 0,
      failed: 2,
    });
    expect((await call({ authorization: `Bearer ${SECRET}` })).status).toBe(207);
  });

  it("отклоняет неверную дату", async () => {
    const response = await call(
      { authorization: `Bearer ${SECRET}` },
      "?date=26-11-2026",
    );
    expect(response.status).toBe(400);
    expect(runDailyCron).not.toHaveBeenCalled();
  });
});
