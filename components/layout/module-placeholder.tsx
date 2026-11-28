import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowUpRight, Sparkles } from "lucide-react";
import { useTranslations } from "next-intl";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

export type ModuleKey =
  | "orders"
  | "pos"
  | "serviceRequests"
  | "tables"
  | "categories"
  | "menuItems"
  | "expenses"
  | "profitLoss"
  | "staff"
  | "attendance"
  | "salaries"
  | "analytics"
  | "activityLogs"
  | "settings"
  | "hotels"
  | "plans"
  | "adminActivityLogs";

export interface ModuleQuickLink {
  href: string;
  labelKey: string;
}

export function ModulePlaceholder({
  moduleKey,
  icon,
  quickLinks = [],
}: {
  moduleKey: ModuleKey;
  icon: ReactNode;
  quickLinks?: ModuleQuickLink[];
}) {
  const t = useTranslations("modules");
  const navT = useTranslations("nav");

  return (
    <div className="space-y-6">
      <PageHeader
        title={t(`${moduleKey}.title`)}
        description={t(`${moduleKey}.description`)}
      />
      <Card className="overflow-hidden">
        <CardContent className="flex flex-col items-center px-6 py-12 text-center sm:px-10">
          <div className="mb-5 grid size-14 place-items-center rounded-2xl bg-primary/10 text-primary">
            {icon}
          </div>
          <Badge variant="secondary" className="mb-4 gap-1.5">
            <Sparkles className="size-3.5" />
            {t("comingSoon")}
          </Badge>
          <h2 className="text-lg font-semibold">{t("placeholderTitle")}</h2>
          <p className="mt-2 max-w-lg text-sm leading-6 text-muted-foreground">
            {t(`${moduleKey}.placeholder`)}
          </p>
          {quickLinks.length > 0 && (
            <nav aria-label={t("quickLinks")} className="mt-7 flex flex-wrap justify-center gap-2">
              {quickLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="inline-flex h-9 items-center gap-2 rounded-md border bg-background px-3 text-sm transition-colors hover:bg-accent"
                >
                  {navT(link.labelKey)}
                  <ArrowUpRight className="size-3.5 text-muted-foreground" />
                </Link>
              ))}
            </nav>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
