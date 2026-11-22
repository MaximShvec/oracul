import postgres from "postgres";

const seedUserId = "11111111-1111-4111-8111-111111111111";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error(
    "Нет DATABASE_URL. Возьмите строку Session pooler в Supabase и положите в .env.local.",
  );
  process.exit(1);
}

const sql = postgres(databaseUrl, { max: 1, prepare: false });

try {
  await sql.begin(async (tx) => {
    await tx`
      insert into auth.users (
        instance_id,
        id,
        aud,
        role,
        email,
        encrypted_password,
        email_confirmed_at,
        raw_app_meta_data,
        raw_user_meta_data,
        created_at,
        updated_at,
        confirmation_token,
        recovery_token,
        email_change_token_new,
        email_change,
        email_change_token_current,
        email_change_confirm_status,
        is_sso_user,
        is_anonymous
      ) values (
        '00000000-0000-0000-0000-000000000000',
        ${seedUserId}::uuid,
        'authenticated',
        'authenticated',
        'seed.user@oracul.invalid',
        '',
        now(),
        '{"provider":"email","providers":["email"]}'::jsonb,
        '{}'::jsonb,
        now(),
        now(),
        '',
        '',
        '',
        '',
        '',
        0,
        false,
        true
      )
      on conflict (id) do nothing
    `;

    const profiles = await tx<{ id: string }[]>`
      select id from public.profiles where id = ${seedUserId}::uuid
    `;
    if (profiles.length === 0) {
      throw new Error(
        "Профиль не создался. Сначала pnpm db:migrate — триггер на auth.users должен создать profiles и wallets.",
      );
    }

    await tx`
      update public.profiles
      set display_name = 'Seed'
      where id = ${seedUserId}::uuid
        and display_name is null
    `;
  });

  console.log(`Тестовый пользователь готов: ${seedUserId}`);
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  console.error(message);
  process.exitCode = 1;
} finally {
  await sql.end();
}
