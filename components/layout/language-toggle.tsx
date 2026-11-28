"use client";

import { Languages } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { setLocale } from "@/i18n/set-locale";
import { Button } from "@/components/ui/button";
import type { Locale } from "@/i18n/request";

export function LanguageToggle() {
  const locale = useLocale();
  const router = useRouter();
  const t = useTranslations("theme");

  async function toggleLocale() {
    await setLocale(locale === "bn" ? "en" : "bn");
    router.refresh();
  }

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      onClick={toggleLocale}
      aria-label={t("language")}
      title={t("language")}
    >
      <Languages className="size-4" />
      <span>{(locale as Locale) === "bn" ? "বাং" : "EN"}</span>
    </Button>
  );
}
