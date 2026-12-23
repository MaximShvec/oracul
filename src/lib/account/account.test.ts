import { afterAll, afterEach, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { startAuthServer } from "@/test/auth-server";

const mocks = vi.hoisted(() => ({
  jar: new Map<string, string>(),
  credit: vi.fn(async () => 25),
  onboarded: true,
}));

vi.mock("next/headers", () => ({
  cookies: async () => ({
    getAll: () => [...mocks.jar].map(([name, value]) => ({ name, value })),
    set: (name: string, value: string) => {
      if (value) mocks.jar.set(name, value);
      else mocks.jar.delete(name);
    },
  }),
}));
vi.mock("@/lib/billing", () => ({ billing: { credit: mocks.credit } }));
vi.mock("@/lib/api/profile", () => ({
  loadProfile: async () => ({ onboardingCompleted: mocks.onboarded }),
}));

type Handler = (request: Request) => Promise<Response>;
const app = "http://localhost:3000";
let auth: Awaited<ReturnType<typeof startAuthServer>>;
let sendEmail: Handler;
let verifyEmail: Handler;
let google: Handler;
let callback: Handler;
let account: () => Promise<Response>;
let supabase: typeof import("@/lib/supabase/server").createSupabaseServerClient;

beforeAll(async () => {
  auth = await startAuthServer();
  vi.stubEnv("NEXT_PUBLIC_APP_URL", app);
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", auth.url);
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "anon");
  vi.stubEnv("NEXT_PUBLIC_ASSETS_URL", "https://cdn.example.com");
  vi.stubEnv("DATABASE_URL", "postgresql://unused");
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "test");
  vi.stubEnv("ACCOUNT_METHODS", "google, email");
  ({ createSupabaseServerClient: supabase } = await import("@/lib/supabase/server"));
  ({ POST: sendEmail } = await import("@/app/api/v1/auth/email/route"));
  ({ POST: verifyEmail } = await import("@/app/api/v1/auth/email/verify/route"));
  ({ POST: google } = await import("@/app/api/v1/auth/google/route"));
  ({ GET: callback } = await import("@/app/auth/callback/route"));
  ({ GET: account } = await import("@/app/api/v1/auth/account/route"));
});

afterAll(async () => {
  vi.unstubAllEnvs();
  await auth.close();
});

beforeEach(() => {
  mocks.jar.clear();
  mocks.credit.mockClear();
  mocks.onboarded = true;
});
afterEach(() => vi.restoreAllMocks());

function post(body: unknown): Request {
  return new Request(app, { method: "POST", body: JSON.stringify(body) });
}

async function anonymous(): Promise<string> {
  const { data } = await (await supabase()).auth.signInAnonymously();
  return data.user?.id ?? "";
}

async function whoami() {
  const { data } = await (await supabase()).auth.getUser();
  return { id: data.user?.id, anonymous: data.user?.is_anonymous };
}

async function errorCode(response: Response): Promise<string> {
  return ((await response.json()) as { error: { code: string } }).error.code;
}

async function throughGoogle(intent: "link" | "login", next = "/mapa") {
  const started = await google(post({ intent, next }));
  let url = ((await started.json()) as { url: string }).url;
  while (!url.startsWith(app)) {
    url = (await fetch(url, { redirect: "manual" })).headers.get("location") ?? app;
  }
  return (await callback(new Request(url))).headers.get("location");
}

async function saveByEmail(email: string): Promise<void> {
  expect((await sendEmail(post({ intent: "link", email }))).status).toBe(204);
  const code = auth.codes.get(email)?.code;
  expect((await verifyEmail(post({ intent: "link", email, code }))).status).toBe(204);
}

it("saves an anonymous account by email without changing the user id", async () => {
  const id = await anonymous();
  await saveByEmail("ana@example.com");
  expect(await whoami()).toEqual({ id, anonymous: false });
  expect(mocks.credit).toHaveBeenCalledWith(
    id,
    expect.any(Number),
    "account_saved",
    `account_saved:${id}`,
  );
  expect(await (await account()).json()).toMatchObject({
    saved: true,
    email: "ana@example.com",
  });
});

it("saves an anonymous account by Google without changing the user id", async () => {
  auth.state.googleEmail = "bia@example.com";
  const id = await anonymous();
  expect(await throughGoogle("link")).toBe(`${app}/mapa?account=saved`);
  expect(await whoami()).toEqual({ id, anonymous: false });
  expect(mocks.credit).toHaveBeenCalledOnce();
});

it("opens the same account on a second device", async () => {
  const id = await anonymous();
  await saveByEmail("carla@example.com");

  mocks.jar.clear();
  expect(await anonymous()).not.toBe(id);
  await sendEmail(post({ intent: "login", email: "Carla@Example.com " }));
  const code = auth.codes.get("carla@example.com")?.code;
  await verifyEmail(post({ intent: "login", email: "carla@example.com", code }));
  expect((await whoami()).id).toBe(id);

  // Тот же адрес через Google ведёт в тот же аккаунт.
  mocks.jar.clear();
  await anonymous();
  auth.state.googleEmail = "carla@example.com";
  expect(await throughGoogle("login", "/chat")).toBe(`${app}/chat?account=welcome`);
  expect((await whoami()).id).toBe(id);
});

it("keeps the anonymous session when Google or email belongs to someone else", async () => {
  auth.state.googleEmail = "duda@example.com";
  await anonymous();
  await throughGoogle("link");

  mocks.jar.clear();
  mocks.credit.mockClear();
  const id = await anonymous();
  expect(await throughGoogle("link")).toBe(`${app}/mapa?account=exists`);
  const taken = await sendEmail(post({ intent: "link", email: "duda@example.com" }));
  expect(taken.status).toBe(409);
  expect(await errorCode(taken)).toBe("exists");
  expect(await whoami()).toEqual({ id, anonymous: true });
  expect(mocks.credit).not.toHaveBeenCalled();
});

it("tells a new Google user that nothing was saved before", async () => {
  await anonymous();
  mocks.onboarded = false;
  auth.state.googleEmail = "nova@example.com";
  expect(await throughGoogle("login", "/chat")).toBe(`${app}/chat?account=fresh`);
});

it("does not create accounts for unknown emails", async () => {
  await anonymous();
  const response = await sendEmail(
    post({ intent: "login", email: "ninguem@example.com" }),
  );
  expect(await errorCode(response)).toBe("not_found");
});

it("stops guessing the code", async () => {
  const id = await anonymous();
  await sendEmail(post({ intent: "link", email: "eva@example.com" }));
  const guess = () =>
    verifyEmail(post({ intent: "link", email: "eva@example.com", code: "000000" }));
  for (let attempt = 0; attempt < 6; attempt += 1) {
    expect(await errorCode(await guess())).toBe("bad_code");
  }
  expect((await guess()).status).toBe(429);
  expect(await whoami()).toEqual({ id, anonymous: true });
});

it("refuses to relink a saved account and stays open to redirects only inside the app", async () => {
  await anonymous();
  await saveByEmail("fabi@example.com");
  expect((await google(post({ intent: "link", next: "/chat" }))).status).toBe(409);
  expect((await google(post({ intent: "login", next: "//evil.com" }))).status).toBe(400);
  const cancelled = await callback(
    new Request(`${app}/auth/callback?error=access_denied&next=https://evil.com`),
  );
  expect(cancelled.headers.get("location")).toBe(`${app}/chat`);
});

it("ignores a code that was issued to another browser", async () => {
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  const id = await anonymous();
  const response = await callback(
    new Request(`${app}/auth/callback?code=stolen&intent=login&next=/chat`),
  );
  expect(response.headers.get("location")).toBe(`${app}/chat?account=failed`);
  expect((await whoami()).id).toBe(id);
});
