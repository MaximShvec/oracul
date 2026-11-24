import "server-only";
import PQueue from "p-queue";
import { logger } from "@/lib/log";

const queue = new PQueue({ concurrency: 2 });

export function enqueue(task: () => Promise<void>): void {
  void queue.add(task).catch((error: unknown) => {
    logger.error(
      { err: error instanceof Error ? error.name : "error" },
      "background task failed",
    );
  });
}
