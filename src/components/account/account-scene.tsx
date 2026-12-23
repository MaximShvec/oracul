"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Ornament } from "@/components/ui/ornament";
import { Portrait } from "@/components/ui/portrait";
import { useWallet } from "@/components/velas/use-wallet";
import type { CharacterId } from "@/lib/shared";
import type { AccountReturnPath } from "@/lib/shared/account";
import { ACCOUNT_SAVED_BONUS } from "@/lib/shared/velas";
import { AccountForm } from "./account-form";
import { useAccountUi } from "./use-account";

/** Предложение сохранить аккаунт от лица персонажа. Показывать, пока useAccountOffer() === true. */
export function AccountScene({
  characterId,
  reason,
  next,
  className = "",
  onClose,
  onLogin,
}: {
  characterId: CharacterId;
  reason: "days" | "chart" | "install";
  next: AccountReturnPath;
  className?: string;
  /** «Agora não». */
  onClose?: () => void;
  /** Человек ушёл в профиль входить в другой аккаунт. */
  onLogin?: () => void;
}) {
  const t = useTranslations("account");
  const router = useRouter();
  const wallet = useWallet();
  const dismiss = useAccountUi((state) => state.dismiss);
  const setLogin = useAccountUi((state) => state.setLogin);
  return (
    <section aria-label={t("title")} className={`step-in ${className}`}>
      <div className="flex items-center gap-3">
        <Portrait characterId={characterId} className="h-12 w-12 shrink-0" />
        <h2 className="text-gilded font-display text-xl leading-tight">{t("title")}</h2>
      </div>
      <Ornament className="mt-2" />
      <p className="mt-3 font-serif text-[1.25rem] leading-snug text-parchment italic">
        {t(`${reason}.${characterId}`)}
      </p>
      {wallet ? (
        <p className="mt-2 text-[0.9rem] text-candle">
          {t("bonus", { count: ACCOUNT_SAVED_BONUS })}
        </p>
      ) : null}
      <div className="mt-4">
        <AccountForm
          intent="link"
          next={next}
          onLogin={() => {
            onLogin?.();
            setLogin(true);
            router.push("/perfil");
          }}
        />
      </div>
      <button
        type="button"
        className="mt-1 min-h-11 w-full text-sm text-mist"
        onClick={() => {
          dismiss();
          onClose?.();
        }}
      >
        {t("later")}
      </button>
    </section>
  );
}
