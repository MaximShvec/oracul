import { NextResponse } from "next/server";
import type { ZodType } from "zod";

export type ApiErrorBody = {
  error: {
    code: string;
    message: string;
  };
};

export function errorJson(
  code: string,
  message: string,
  status: number,
): NextResponse<ApiErrorBody> {
  return NextResponse.json({ error: { code, message } }, { status });
}

export async function parseBody<T>(
  request: Request,
  schema: ZodType<T>,
): Promise<{ ok: true; data: T } | { ok: false; response: NextResponse<ApiErrorBody> }> {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return {
      ok: false,
      response: errorJson("invalid_json", "Request body must be JSON.", 400),
    };
  }

  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      response: errorJson("invalid_body", "Invalid request body.", 400),
    };
  }
  return { ok: true, data: parsed.data };
}
