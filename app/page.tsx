
"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { ArrowRight, BarChart3, ChefHat, QrCode, Utensils } from "lucide-react";
import { LanguageToggle } from "@/components/layout/language-toggle";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { buttonVariants } from "@/components/ui/button";
import { useAuthStore } from "@/stores/auth.store";
import { useBrandThemeStore, type Brand } from "@/stores/brand-theme.store";
import { getRoleHome } from "@/lib/session";

const brands: { value: Brand; color: string }[] = [
  { value: "orange", color: "#EA580C" },
  { value: "emerald", color: "#059669" },
  { value: "indigo", color: "#4F46E5" },
  { value: "rose", color: "#E11D48" },
  { value: "amber", color: "#D97706" },
  { value: "slate", color: "#334155" },
];

export default function Home() {
  const t = useTranslations("landing");
  const themeT = useTranslations("theme");
  const locale = useTranslations();
  const user = useAuthStore((state) => state.user);
  const accessToken = useAuthStore((state) => state.accessToken);
  const isHydrated = useAuthStore((state) => state.isHydrated);
  const brand = useBrandThemeStore((state) => state.brand);
  const setBrand = useBrandThemeStore((state) => state.setBrand);
  const loggedIn = isHydrated && Boolean(accessToken && user);
  const dashboardHref = user ? getRoleHome(user.role) : "/dashboard";
  const highlights = [
    { icon: QrCode, title: t("qrTitle"), description: t("qrDescription") },
    { icon: ChefHat, title: t("operationsTitle"), description: t("operationsDescription") },
    { icon: BarChart3, title: t("insightsTitle"), description: t("insightsDescription") },
  ];

  return (
    <main className="min-h-screen bg-background">
      <header className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2 font-semibold">
          <span className="grid size-9 place-items-center rounded-xl bg-primary text-sm text-primary-foreground">EM</span>
          <span>EasyMenu</span>
        </Link>
        <div className="flex items-center gap-1">
          <LanguageToggle />
          <ThemeToggle />
        </div>
      </header>

      <section className="mx-auto grid max-w-7xl gap-12 px-4 pb-16 pt-12 sm:px-6 sm:pt-20 lg:grid-cols-[1.2fr_0.8fr] lg:items-center lg:px-8 lg:pb-24">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1 text-sm text-muted-foreground">
            <Utensils className="size-4 text-primary" />
            {t("eyebrow")}
          </span>
          <h1 className="mt-6 max-w-3xl text-4xl font-semibold tracking-tight sm:text-5xl lg:text-6xl">
            {t("headline")}
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-8 text-muted-foreground">{t("description")}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href={loggedIn ? dashboardHref : "/register"} className={buttonVariants({ size: "lg" })}>
              {loggedIn ? t("openDashboard") : t("startTrial")}
              <ArrowRight className="size-4" />
            </Link>
            {!loggedIn && (
              <Link href="/login" className={buttonVariants({ size: "lg", variant: "outline" })}>
                {t("login")}
              </Link>
            )}
          </div>
          <p className="mt-3 text-sm text-muted-foreground">{t("trialNote")}</p>
        </div>

        <div className="rounded-3xl border bg-card p-5 shadow-sm sm:p-7">
          <div className="flex items-center justify-between border-b pb-4">
            <div>
              <p className="text-sm text-muted-foreground">{t("previewLabel")}</p>
              <p className="mt-1 font-semibold">EasyMenu</p>
            </div>
            <span className="grid size-11 place-items-center rounded-xl bg-primary/10 text-primary">
              <Utensils className="size-5" />
            </span>
          </div>
          <div className="space-y-3 py-5">
            {["menuItemOne", "menuItemTwo", "menuItemThree"].map((item, index) => (
              <div className="flex items-center justify-between rounded-xl bg-muted/60 p-4" key={item}>
                <div>
                  <p className="font-medium">{t(item)}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{t("menuItemDetail")}</p>
                </div>
                <span className="text-sm font-semibold text-primary">৳{[280, 360, 240][index]}</span>
              </div>
            ))}
          </div>
          <Link href="/register" className={buttonVariants({ className: "w-full" })}>
            {t("previewAction")}
          </Link>
        </div>
      </section>

      <section className="border-y bg-muted/30">
        <div className="mx-auto grid max-w-7xl gap-4 px-4 py-10 sm:grid-cols-3 sm:px-6 lg:px-8">
          {highlights.map(({ icon: Icon, title, description }) => (
            <article key={title} className="rounded-2xl border bg-card p-5">
              <span className="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary"><Icon className="size-5" /></span>
              <h2 className="mt-4 font-semibold">{title}</h2>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">{description}</p>
            </article>
          ))}
        </div>
      </section>

      <footer className="mx-auto flex max-w-7xl flex-col gap-5 px-4 py-8 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
        <p className="text-sm text-muted-foreground">{t("footer")}</p>
        <div className="flex items-center gap-3">
          <span className="text-sm text-muted-foreground">{locale("theme.brandColor")}</span>
          {brands.map((preset) => (
            <button
              key={preset.value}
              type="button"
              title={themeT(`brands.${preset.value}`)}
              aria-label={themeT(`brands.${preset.value}`)}
              aria-pressed={brand === preset.value}
              onClick={() => setBrand(preset.value)}
              className="size-7 rounded-full border-2 border-background shadow ring-offset-2 transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              style={{
                backgroundColor: preset.color,
                outline: brand === preset.value ? `2px solid ${preset.color}` : undefined,
              }}
            />
          ))}
        </div>
      </footer>
    </main>
  );
}
