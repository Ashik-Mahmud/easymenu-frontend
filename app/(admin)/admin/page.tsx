"use client";

import { useQuery } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { Building2, CircleDollarSign, Clock3, Store } from "lucide-react";
import { LoadingCards } from "@/components/dashboard/loading-cards";
import { EmptyState } from "@/components/shared/empty-state";
import { api } from "@/lib/api";
import { useAuthStore } from "@/stores/auth.store";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface AdminOverview {
  totalHotels?: number;
  activeHotels?: number;
  estimatedMrr?: number;
  expiringTrialsNext3Days?: number;
  expiringTrials?: Array<{ id: string; hotelName: string; ownerName?: string; endDate: string }>;
}

export default function AdminOverviewPage() {
  const t = useTranslations("admin");
  const locale = useLocale();
  const isHydrated = useAuthStore((state) => state.isHydrated);
  const accessToken = useAuthStore((state) => state.accessToken);
  const query = useQuery({
    queryKey: ["dashboard", "super-admin"],
    queryFn: async () => (await api.get<AdminOverview>("/dashboard/super-admin")).data,
    enabled: isHydrated && Boolean(accessToken),
  });
  const number = new Intl.NumberFormat(locale === "bn" ? "bn-BD" : "en-BD");
  const money = new Intl.NumberFormat(locale === "bn" ? "bn-BD" : "en-BD", {
    style: "currency",
    currency: "BDT",
    maximumFractionDigits: 0,
  });

  if (query.isPending) return <div className="space-y-6"><h1 className="text-2xl font-semibold">{t("overviewTitle")}</h1><LoadingCards /></div>;
  if (query.isError) {
    return <Alert variant="destructive"><AlertTitle>{t("dataLoadErrorTitle")}</AlertTitle><AlertDescription>{t("dataLoadErrorDescription")}</AlertDescription></Alert>;
  }

  const data = query.data;
  const cards = [
    { label: t("totalHotels"), value: number.format(data.totalHotels ?? 0), Icon: Building2 },
    { label: t("activeHotels"), value: number.format(data.activeHotels ?? 0), Icon: Store },
    { label: t("estimatedMrr"), value: money.format(data.estimatedMrr ?? 0), Icon: CircleDollarSign },
    { label: t("expiringTrials"), value: number.format(data.expiringTrialsNext3Days ?? 0), Icon: Clock3 },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">{t("overviewTitle")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("overviewDescription")}</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(({ label, value, Icon }) => (
          <Card key={label}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{label}</CardTitle>
              <Icon className="size-4 text-muted-foreground" />
            </CardHeader>
            <CardContent><p className="text-2xl font-semibold">{value}</p></CardContent>
          </Card>
        ))}
      </div>
      <Card>
        <CardHeader><CardTitle>{t("trialsExpiringSoon")}</CardTitle></CardHeader>
        <CardContent>
          {data.expiringTrials?.length ? (
            <ul className="divide-y">
              {data.expiringTrials.map((trial) => (
                <li key={trial.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                  <div>
                    <p className="font-medium">{trial.hotelName}</p>
                    {trial.ownerName && <p className="text-sm text-muted-foreground">{trial.ownerName}</p>}
                  </div>
                  <time className="text-sm text-muted-foreground" dateTime={trial.endDate}>
                    {new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(new Date(trial.endDate))}
                  </time>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              compact
              icon={Clock3}
              title={t("noExpiringTrials")}
              description={t("noExpiringTrialsDescription")}
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
