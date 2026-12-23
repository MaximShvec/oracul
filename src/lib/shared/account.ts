import { z } from "zod";

export const accountMethods = ["google", "email"] as const;
export type AccountMethod = (typeof accountMethods)[number];

/** link — сохранить текущий анонимный аккаунт, login — войти в уже сохранённый. */
export const accountIntents = ["link", "login"] as const;
export type AccountIntent = (typeof accountIntents)[number];

/** Экраны, на которые можно вернуться после Google. Другие адреса не принимаем (open redirect). */
export const accountReturnPaths = [
  "/chat",
  "/tarot",
  "/sonhos",
  "/mapa",
  "/compat",
  "/perfil",
  "/onboarding",
] as const;
export type AccountReturnPath = (typeof accountReturnPaths)[number];

export function accountReturnPath(value: string | null): AccountReturnPath {
  return accountReturnPaths.find((path) => path === value) ?? "/chat";
}

/** Чем закончился вход: приходит с сервера в ?account= и показывается уведомлением. */
export const accountOutcomes = ["saved", "welcome", "fresh", "exists", "failed"] as const;
export type AccountOutcome = (typeof accountOutcomes)[number];

export function parseOutcome(value: string | null): AccountOutcome | null {
  return accountOutcomes.find((outcome) => outcome === value) ?? null;
}

const email = z.string().trim().toLowerCase().max(200).pipe(z.email());

export const googleStartSchema = z.object({
  intent: z.enum(accountIntents),
  next: z.enum(accountReturnPaths),
});

export const emailStartSchema = z.object({ intent: z.enum(accountIntents), email });

export const emailVerifySchema = z.object({
  intent: z.enum(accountIntents),
  email,
  // Длина кода настраивается в Supabase (6–10 цифр).
  code: z
    .string()
    .trim()
    .regex(/^\d{6,10}$/),
});

export const accountViewSchema = z.object({
  /** Способы, включённые на сервере. Пустой список — вход скрыт. */
  methods: z.array(z.enum(accountMethods)),
  saved: z.boolean(),
  email: z.string().nullable(),
});
export type AccountView = z.infer<typeof accountViewSchema>;
