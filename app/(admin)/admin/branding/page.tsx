"use client";

import { Check, Palette } from "lucide-react";
import { useTranslations } from "next-intl";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useBrandThemeStore, type Brand } from "@/stores/brand-theme.store";

const presets: Array<{ name: Brand; light: string; dark: string }> = [
  { name: "orange", light: "#EA580C", dark: "#F97316" },
  { name: "emerald", light: "#059669", dark: "#10B981" },
  { name: "indigo", light: "#4F46E5", dark: "#6366F1" },
  { name: "rose", light: "#E11D48", dark: "#F43F5E" },
  { name: "amber", light: "#D97706", dark: "#F59E0B" },
  { name: "slate", light: "#334155", dark: "#E2E8F0" },
];

export default function BrandingPage() {
  const t = useTranslations("branding");
  const themeT = useTranslations("theme");
  const brand = useBrandThemeStore((state) => state.brand);
  const setBrand = useBrandThemeStore((state) => state.setBrand);

  return (
    <div className="space-y-6">
      <PageHeader title={t("title")} description={t("description")} />
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {presets.map((preset) => {
          const selected = brand === preset.name;
          return (
            <button
              key={preset.name}
              type="button"
              onClick={() => setBrand(preset.name)}
              aria-pressed={selected}
              className="rounded-xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              <Card className={`h-full transition-colors ${selected ? "border-primary ring-1 ring-primary" : "hover:border-primary/50"}`}>
                <CardHeader className="flex flex-row items-center justify-between space-y-0">
                  <div className="flex items-center gap-3">
                    <span className="size-9 rounded-full ring-4 ring-muted" style={{ backgroundColor: preset.light }} />
                    <div>
                      <CardTitle className="text-base">{themeT(`brands.${preset.name}`)}</CardTitle>
                      <CardDescription>{t("presetDescription")}</CardDescription>
                    </div>
                  </div>
                  {selected && <Badge className="gap-1"><Check className="size-3" />{t("selected")}</Badge>}
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span className="size-3 rounded-full" style={{ backgroundColor: preset.light }} />
                    <span>{t("lightPreset")}: {preset.light}</span>
                    <span className="ml-auto size-3 rounded-full" style={{ backgroundColor: preset.dark }} />
                    <span>{t("darkPreset")}: {preset.dark}</span>
                  </div>
                </CardContent>
              </Card>
            </button>
          );
        })}
      </section>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Palette className="size-5 text-primary" />{t("previewTitle")}</CardTitle>
          <CardDescription>{t("previewDescription")}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center gap-3">
          <Button type="button">{t("primaryButton")}</Button>
          <Badge>{t("activeBadge")}</Badge>
          <div className="flex rounded-lg border p-1" role="tablist" aria-label={t("previewTabs")}>
            <button type="button" role="tab" aria-selected="true" className="rounded-md bg-primary px-3 py-1.5 text-sm text-primary-foreground">
              {t("activeTab")}
            </button>
            <button type="button" role="tab" aria-selected="false" className="rounded-md px-3 py-1.5 text-sm text-muted-foreground">
              {t("inactiveTab")}
            </button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
