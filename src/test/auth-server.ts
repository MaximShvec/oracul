import { createHash, randomUUID } from "node:crypto";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";

type StubUser = {
  id: string;
  email: string | null;
  anonymous: boolean;
  google: string | null;
  pendingEmail: string | null;
};
type Flow = { challenge: string; userId: string };

export type AuthServerOptions = {
  port?: number;
  /** Вызывается для каждого нового пользователя: в Supabase это делает триггер на auth.users. */
  onUser?: (id: string) => Promise<void>;
};

/**
 * Заглушка Supabase Auth для тестов. Повторяет ответы GoTrue v2.200 (user.go, identity.go,
 * verify.go, external.go, token_oidc.go) для анонимного входа, почты с кодом и Google. Письма не отправляет:
 * последний код лежит в codes, а «страница Google» сразу возвращает googleEmail.
 */
export async function startAuthServer(options: AuthServerOptions = {}) {
  const users = new Map<string, StubUser>();
  const tokens = new Map<string, string>();
  const refresh = new Map<string, string>();
  const flows = new Map<string, Flow>();
  const codes = new Map<string, { code: string; userId: string; type: string }>();
  const state = { googleEmail: "google@example.com" };

  const createUser = async (fields: Partial<StubUser>): Promise<StubUser> => {
    const user: StubUser = {
      id: randomUUID(),
      email: null,
      anonymous: false,
      google: null,
      pendingEmail: null,
      ...fields,
    };
    users.set(user.id, user);
    await options.onUser?.(user.id);
    return user;
  };
  const view = (user: StubUser) => ({
    id: user.id,
    aud: "authenticated",
    role: "authenticated",
    email: user.email ?? "",
    is_anonymous: user.anonymous,
    app_metadata: {},
    user_metadata: {},
    created_at: new Date().toISOString(),
  });
  const session = (user: StubUser) => {
    const part = (value: unknown) =>
      Buffer.from(JSON.stringify(value)).toString("base64url");
    const exp = Math.floor(Date.now() / 1000) + 3600;
    const accessToken = `${part({ alg: "HS256", typ: "JWT" })}.${part({ sub: user.id, exp, jti: randomUUID() })}.c3R1Yg`;
    const refreshToken = randomUUID();
    tokens.set(accessToken, user.id);
    refresh.set(refreshToken, user.id);
    return {
      access_token: accessToken,
      refresh_token: refreshToken,
      token_type: "bearer",
      expires_in: 3600,
      expires_at: exp,
      user: view(user),
    };
  };
  const byEmail = (email: string) => [...users.values()].find((u) => u.email === email);
  const sendCode = (email: string, userId: string, type: string) => {
    const code = String(100000 + Math.floor(Math.random() * 900000));
    codes.set(email, { code, userId, type });
  };

  const handle = async (request: IncomingMessage, response: ServerResponse) => {
    const url = new URL(request.url ?? "/", "http://stub");
    const path = url.pathname.replace(/^\/auth\/v1/, "");
    let raw = "";
    for await (const chunk of request) raw += String(chunk);
    const body = (raw ? JSON.parse(raw) : {}) as Record<string, string | boolean>;
    const json = (status: number, value: unknown) => {
      response.writeHead(status, { "content-type": "application/json" });
      response.end(JSON.stringify(value));
    };
    const fail = (status: number, code: string) =>
      json(status, { code: status, error_code: code, msg: code });
    const bearer = request.headers.authorization?.replace("Bearer ", "") ?? "";
    const current = users.get(tokens.get(bearer) ?? "");
    const google = (linkTo: string | null) => {
      const back = new URL("/google", `http://${request.headers.host}`);
      back.searchParams.set("redirect_to", url.searchParams.get("redirect_to") ?? "");
      back.searchParams.set("challenge", url.searchParams.get("code_challenge") ?? "");
      if (linkTo) back.searchParams.set("link", linkTo);
      return back.toString();
    };
    const redirect = (to: string) => {
      response.writeHead(302, { location: to });
      response.end();
    };

    if (path === "/signup") {
      return json(200, session(await createUser({ anonymous: true })));
    }
    if (path === "/logout") return json(204, {});
    if (path === "/user" && request.method === "GET") {
      return current ? json(200, view(current)) : fail(403, "bad_jwt");
    }
    if (path === "/user" && request.method === "PUT") {
      if (!current) return fail(403, "bad_jwt");
      const email = String(body.email);
      if (byEmail(email)) return fail(422, "email_exists");
      current.pendingEmail = email;
      sendCode(email, current.id, "email_change");
      return json(200, view(current));
    }
    if (path === "/otp") {
      const email = String(body.email);
      const known = byEmail(email);
      if (!known) return fail(422, "otp_disabled");
      sendCode(email, known.id, "email");
      return json(200, {});
    }
    if (path === "/verify") {
      const email = String(body.email);
      const sent = codes.get(email);
      const user = users.get(sent?.userId ?? "");
      if (!sent || !user || sent.code !== body.token || sent.type !== body.type) {
        return fail(403, "otp_expired");
      }
      codes.delete(email);
      if (sent.type === "email_change") {
        user.email = user.pendingEmail;
        user.pendingEmail = null;
        user.anonymous = false;
      }
      return json(200, session(user));
    }
    if (path === "/user/identities/authorize") {
      return current ? json(200, { url: google(current.id) }) : fail(403, "bad_jwt");
    }
    if (path === "/authorize") return redirect(google(null));
    if (path === "/google") {
      const back = new URL(url.searchParams.get("redirect_to") ?? "");
      const email = state.googleEmail;
      const target = users.get(url.searchParams.get("link") ?? "");
      const owner = [...users.values()].find((u) => u.google === email);
      if (target && (owner || byEmail(email))) {
        back.searchParams.set("error", "server_error");
        back.searchParams.set(
          "error_code",
          owner ? "identity_already_exists" : "email_exists",
        );
        return redirect(back.toString());
      }
      const user = target ?? owner ?? byEmail(email) ?? (await createUser({}));
      Object.assign(user, { google: email, email, anonymous: false });
      const code = randomUUID();
      flows.set(code, {
        challenge: url.searchParams.get("challenge") ?? "",
        userId: user.id,
      });
      back.searchParams.set("code", code);
      return redirect(back.toString());
    }
    if (path === "/token" && url.searchParams.get("grant_type") === "pkce") {
      const flow = flows.get(String(body.auth_code));
      const challenge = createHash("sha256")
        .update(String(body.code_verifier))
        .digest("base64url");
      if (!flow || flow.challenge !== challenge) return fail(400, "bad_code_verifier");
      flows.delete(String(body.auth_code));
      return json(200, session(users.get(flow.userId) as StubUser));
    }
    if (path === "/token" && url.searchParams.get("grant_type") === "id_token") {
      const claims = JSON.parse(
        Buffer.from(String(body.id_token).split(".")[1] ?? "", "base64url").toString(),
      ) as { email: string; nonce: string };
      const nonce = createHash("sha256").update(String(body.nonce)).digest("hex");
      if (claims.nonce !== nonce) return fail(400, "invalid_nonce");
      const owner = [...users.values()].find((u) => u.google === claims.email);
      if (body.link_identity) {
        if (!current) return fail(403, "bad_jwt");
        if (owner) return fail(422, "identity_already_exists");
        if (byEmail(claims.email)) return fail(400, "email_exists");
      }
      const user =
        (body.link_identity ? current : (owner ?? byEmail(claims.email))) ??
        (await createUser({}));
      Object.assign(user, {
        google: claims.email,
        email: claims.email,
        anonymous: false,
      });
      return json(200, session(user));
    }
    if (path === "/token") {
      const user = users.get(refresh.get(String(body.refresh_token)) ?? "");
      return user ? json(200, session(user)) : fail(400, "refresh_token_not_found");
    }
    return fail(404, "not_found");
  };

  const server = createServer((request, response) => {
    void handle(request, response).catch(() => {
      response.writeHead(500);
      response.end();
    });
  });
  await new Promise<void>((resolve) =>
    server.listen(options.port ?? 0, "127.0.0.1", resolve),
  );
  const { port } = server.address() as AddressInfo;
  return {
    url: `http://127.0.0.1:${port}`,
    users,
    codes,
    state,
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}
