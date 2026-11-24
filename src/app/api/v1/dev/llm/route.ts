import { z } from "zod";
import { errorJson, parseBody } from "@/lib/api/http";
import { createSseResponse } from "@/lib/api/sse";
import { streamCompletion } from "@/lib/llm";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const bodySchema = z.object({
  profile: z.enum(["chat", "interpret", "utility"]).default("chat"),
  message: z.string().min(1).max(1500),
});

export async function POST(request: Request) {
  if (process.env.NODE_ENV !== "development") {
    return errorJson("not_found", "Not found.", 404);
  }

  const parsed = await parseBody(request, bodySchema);
  if (!parsed.ok) return parsed.response;

  const { profile, message } = parsed.data;
  return createSseResponse(request, {
    run: async (send, signal) => {
      for await (const event of streamCompletion({
        profile,
        messages: [{ role: "user", content: message }],
        signal,
      })) {
        if (event.type === "token") send("token", { text: event.text });
        else {
          send("done", {
            model: event.model,
            provider: event.provider,
            usage: event.usage,
            costUsd: event.costUsd,
          });
        }
      }
    },
  });
}
