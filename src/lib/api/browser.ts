export type SseEvent = {
  event: string;
  data: unknown;
};

export function consumeSse(buffer: string): { events: SseEvent[]; rest: string } {
  const parts = buffer.split("\n\n");
  const rest = parts.pop() ?? "";
  const events: SseEvent[] = [];

  for (const part of parts) {
    let event = "message";
    const dataLines: string[] = [];
    for (const line of part.split("\n")) {
      if (line.startsWith(":") || line === "") continue;
      if (line.startsWith("event:")) {
        event = line.slice("event:".length).trim();
        continue;
      }
      if (line.startsWith("data:")) {
        dataLines.push(line.slice("data:".length).trim());
      }
    }
    if (dataLines.length === 0) continue;
    const raw = dataLines.join("\n");
    try {
      events.push({ event, data: JSON.parse(raw) as unknown });
    } catch {
      events.push({ event, data: raw });
    }
  }

  return { events, rest };
}

export async function readSse(
  response: Response,
  onEvent: (event: SseEvent) => void,
  signal: AbortSignal,
): Promise<void> {
  if (!response.body) {
    throw new Error("The stream has no body.");
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  try {
    while (!signal.aborted) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const consumed = consumeSse(buffer);
      buffer = consumed.rest;
      for (const event of consumed.events) onEvent(event);
    }
  } finally {
    reader.releaseLock();
  }
}

export function buildApiInit(init: RequestInit = {}): RequestInit {
  const headers = new Headers(init.headers);
  if (init.body !== undefined && !headers.has("content-type")) {
    headers.set("content-type", "application/json");
  }
  return {
    ...init,
    headers,
    credentials: "same-origin",
  };
}

export function apiFetch(path: string, init?: RequestInit): Promise<Response> {
  return fetch(path, buildApiInit(init));
}

export class ApiError extends Error {
  constructor(readonly status: number) {
    super(`Request failed with ${status}`);
  }
}

export type MeResponse = {
  user: { id: string; isAnonymous: boolean };
  profile: {
    onboardingCompleted: boolean;
    defaultCharacter?: string | null;
    sunSign?: string | null;
    gender?: string | null;
    pwaInstalled?: boolean;
  };
};

export async function ensureMe(): Promise<MeResponse> {
  let response = await apiFetch("/api/v1/me");
  if (response.status === 401) {
    const created = await apiFetch("/api/v1/auth/anonymous", { method: "POST" });
    if (!created.ok) {
      throw new ApiError(created.status);
    }
    response = await apiFetch("/api/v1/me");
  }
  if (!response.ok) {
    throw new ApiError(response.status);
  }
  return (await response.json()) as MeResponse;
}
