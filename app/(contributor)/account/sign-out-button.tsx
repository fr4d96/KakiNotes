"use client";

import { useTranslations } from "next-intl";
import { signOut } from "@/lib/auth/sign-out";

export function SignOutButton() {
  const t = useTranslations("nav");
  return (
    <form action={signOut}>
      <button
        type="submit"
        className="journiq-button border border-border-subtle text-sm"
      >
        {t("signOut")}
      </button>
    </form>
  );
}
