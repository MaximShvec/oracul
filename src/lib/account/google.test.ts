import { afterAll, afterEach, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { startAuthServer } from "@/test/auth-server";

const mocks = vi.hoisted(() => ({
  jar: new Map<string, string>(),
  credit: vi.fn(async () => 25),
  onboarded: true,
}));

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) =>
      mocks.jar.has(name) ? { name, value: mocks.jar.get(name) } : undefined,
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
let google: Handler;
let callback: Handler;
let finish: Handler;
let supabase: typeof import("@/lib/supabase/server").createSupabaseServerClient;

beforeAll(async () => {
  auth = await startAuthServer();
  vi.stubEnv("NEXT_PUBLIC_APP_URL", app);
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", auth.url);
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "anon");
  vi.stubEnv("NEXT_PUBLIC_ASSETS_URL", "https://cdn.example.com");
  vi.stubEnv("DATABASE_URL", "postgresql://unused");
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "test");
  vi.stubEnv("ACCOUNT_METHODS", "google");
  vi.stubEnv("GOOGLE_CLIENT_ID", "client.apps.googleusercontent.com");
  ({ createSupabaseServerClient: supabase } = await import("@/lib/supabase/server"));
  ({ POST: google } = await import("@/app/api/v1/auth/google/route"));
  ({ POST: callback } = await import("@/app/auth/google/callback/route"));
  ({ GET: finish } = await import("@/app/auth/google/finish/route"));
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

async function anonymous(): Promise<string> {
  const { data } = await (await supabase()).auth.signInAnonymously();
  return data.user?.id ?? "";
}

async function whoami() {
  const { data } = await (await supabase()).auth.getUser();
  return { id: data.user?.id, anonymous: data.user?.is_anonymous };
}

async function start(intent: "link" | "login", next = "/mapa"): Promise<URL> {
  const response = await google(
    new Request(app, { method: "POST", body: JSON.stringify({ intent, next }) }),
  );
  return new URL(((await response.json()) as { url: string }).url);
}

/** То, что присылает страница Google после входа. */
function answer(page: URL, email: string): Record<string, string> {
  const claims = { email, nonce: page.searchParams.get("nonce") };
  return {
    state: page.searchParams.get("state") ?? "",
    id_token: `h.${Buffer.from(JSON.stringify(claims)).toString("base64url")}.s`,
  };
}

async function returnWith(fields: Record<string, string>) {
  const posted = await callback(
    new Request(`${app}/auth/google/callback`, {
      method: "POST",
      body: new URLSearchParams(fields),
    }),
  );
  expect(posted.status).toBe(303);
  const target = posted.headers.get("location") ?? "";
  expect(target.startsWith(`${app}/auth/google/finish`)).toBe(true);
  return (await finish(new Request(target))).headers.get("location");
}

it("sends people to Google with our own address", async () => {
  const page = await start("login");
  expect(page.origin).toBe("https://accounts.google.com");
  expect(page.searchParams.get("redirect_uri")).toBe(`${app}/auth/google/callback`);
  expect(page.searchParams.get("response_type")).toBe("id_token");
});

it("saves the account without changing the user id and rewards it once", async () => {
  const id = await anonymous();
  const fields = answer(await start("link"), "ana@example.com");
  expect(await returnWith(fields)).toBe(`${app}/mapa?account=saved`);
  expect(await whoami()).toEqual({ id, anonymous: false });
  expect(mocks.credit).toHaveBeenCalledOnce();

  // Второй раз тот же ответ Google уже не работает.
  expect(await returnWith(fields)).toBe(`${app}/chat?account=failed`);
  expect(mocks.credit).toHaveBeenCalledOnce();
});

it("opens the saved account on a second device", async () => {
  const id = await anonymous();
  await returnWith(answer(await start("link"), "bia@example.com"));
  mocks.jar.clear();
  expect(await anonymous()).not.toBe(id);
  const page = await start("login", "/chat");
  expect(await returnWith(answer(page, "bia@example.com"))).toBe(
    `${app}/chat?account=welcome`,
  );
  expect((await whoami()).id).toBe(id);
});

it("keeps the anonymous session when this Google belongs to someone else", async () => {
  await anonymous();
  await returnWith(answer(await start("link"), "duda@example.com"));
  mocks.jar.clear();
  mocks.credit.mockClear();
  const id = await anonymous();
  const page = await start("link");
  expect(await returnWith(answer(page, "duda@example.com"))).toBe(
    `${app}/mapa?account=exists`,
  );
  expect(await whoami()).toEqual({ id, anonymous: true });
  expect(mocks.credit).not.toHaveBeenCalled();
});

it("ignores an answer from another browser", async () => {
  const foreign = answer(await start("login"), "evil@example.com");
  mocks.jar.clear();
  const id = await anonymous();
  expect(await returnWith(foreign)).toBe(`${app}/chat?account=failed`);
  await start("login", "/chat");
  expect(await returnWith(foreign)).toBe(`${app}/chat?account=failed`);
  expect(await whoami()).toEqual({ id, anonymous: true });
});

it("returns quietly when the person closes the Google page", async () => {
  await anonymous();
  const page = await start("link");
  const state = page.searchParams.get("state") ?? "";
  expect(await returnWith({ state, error: "access_denied" })).toBe(`${app}/mapa`);
});
