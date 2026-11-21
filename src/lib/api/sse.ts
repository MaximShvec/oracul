type SendEvent = (name: string, data: unknown) => void;

const encoder = new TextEncoder();

export function createSseResponse(
  request: Request,
  options: {
    heartbeatMs?: number;
    run: (send: SendEvent, signal: AbortSignal) => Promise<void>;
  },
): Response {
  const heartbeatMs = options.heartbeatMs ?? 15_000;
  let timer: ReturnType<typeof setInterval> | undefined;

  const stream = new ReadableStream({
    async start(controller) {
      const sendRaw = (chunk: string) => {
        try {
          controller.enqueue(encoder.encode(chunk));
        } catch {
          // Контроллер уже закрыт отменой.
        }
      };
      const send: SendEvent = (name, data) => {
        sendRaw(`event: ${name}\ndata: ${JSON.stringify(data)}\n\n`);
      };

      const stop = () => {
        if (timer) {
          clearInterval(timer);
          timer = undefined;
        }
      };

      const close = () => {
        stop();
        try {
          controller.close();
        } catch {
          // Уже закрыт.
        }
      };

      timer = setInterval(() => {
        sendRaw(": heartbeat\n\n");
      }, heartbeatMs);
      request.signal.addEventListener("abort", close, { once: true });
      if (request.signal.aborted) {
        close();
        return;
      }

      try {
        await options.run(send, request.signal);
      } catch {
        if (!request.signal.aborted) {
          send("error", { code: "stream_error", message: "The stream failed." });
        }
      } finally {
        request.signal.removeEventListener("abort", close);
        close();
      }
    },
    cancel() {
      if (timer) {
        clearInterval(timer);
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
