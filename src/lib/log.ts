import "server-only";
import pino from "pino";

// Тексты сообщений, почта и данные рождения в логи не попадают даже если их передали по ошибке.
export const logger = pino({
  level: process.env.LOG_LEVEL ?? "info",
  redact: {
    paths: [
      "email",
      "*.email",
      "birthDate",
      "birth_date",
      "birthTime",
      "birth_time",
      "birthPlace",
      "birth_place",
      "content",
      "message",
      "req.body",
    ],
    censor: "[redacted]",
  },
});
