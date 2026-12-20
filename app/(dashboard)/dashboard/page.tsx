"use client";

import { LoadingCards, LoadingPanel } from "@/components/dashboard/loading-cards";
import { EmptyState } from "@/components/shared/empty-state";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { api } from "@/lib/api";
import { useAuthStore } from "@/stores/auth.store";
import { useQuery } from "@tanstack/react-query";
import { Activity, Banknote, ChartNoAxesCombined, ClipboardList, Table2, UtensilsCrossed } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import {
    Area,
    AreaChart,
    CartesianGrid,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts";

interface OverviewData {
  todaySales?: number;
  todayOrdersCount?: number;
  activeOrdersCount?: number;
  tablesSummary?: { occupied: number; total: number; available: number };
  topSellingItems?: Array<{ id?: string; name: string; quantitySold: number; sales?: number }>;
  revenueTrend?: Array<{ date: string; revenue: number }>;
}

export default function HotelOverviewPage() {
  const t = useTranslations("dashboard");
  const empty = useTranslations("emptyState");
  const locale = useLocale();
  const isHydrated = useAuthStore((state) => state.isHydrated);
  const accessToken = useAuthStore((state) => state.accessToken);
  const query = useQuery({
    queryKey: ["dashboard", "overview"],
    queryFn: async () => (await api.get<OverviewData>("/dashboard/overview")).data,
    enabled: isHydrated && Boolean(accessToken),
  });
  const money = new Intl.NumberFormat(locale === "bn" ? "bn-BD" : "en-BD", {
    style: "currency",
    currency: "BDT",
    maximumFractionDigits: 0,
  });
  const number = new Intl.NumberFormat(locale === "bn" ? "bn-BD" : "en-BD");
  const data = query.data;
  const cards = [
    { title: t("todaySales"), value: money.format(data?.todaySales ?? 0), icon: Banknote },
    { title: t("todayOrders"), value: number.format(data?.todayOrdersCount ?? 0), icon: ClipboardList },
    { title: t("activeOrders"), value: number.format(data?.activeOrdersCount ?? 0), icon: Activity },
    { title: t("tablesOccupied"), value: `${number.format(data?.tablesSummary?.occupied ?? 0)} / ${number.format(data?.tablesSummary?.total ?? 0)}`, icon: Table2 },
  ];

  if (query.isPending) {
    return (
      <div className="space-y-6">
        <div><h1 className="text-2xl font-semibold">{t("overviewTitle")}</h1></div>
        <LoadingCards />
        <LoadingPanel />
      </div>
    );
  }
  if (query.isError) {
    return (
      <Alert variant="destructive">
        <AlertTitle>{t("dataLoadErrorTitle")}</AlertTitle>
        <AlertDescription>{t("dataLoadErrorDescription")}</AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">{t("overviewTitle")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("overviewDescription")}</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(({ title, value, icon: Icon }) => (
          <Card key={title}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{title}</CardTitle>
              <Icon className="size-4 text-muted-foreground" />
            </CardHeader>
            <CardContent><p className="text-2xl font-semibold font-mono">{value}</p></CardContent>
          </Card>
        ))}
      </div>
      <div className="grid gap-4 xl:grid-cols-[1.6fr_1fr]">
        <Card>
          <CardHeader><CardTitle>{t("revenueTrend")}</CardTitle></CardHeader>
          <CardContent>
            {data?.revenueTrend?.length ? (
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data.revenueTrend} margin={{ left: 8, right: 12, top: 8 }}>
                    <defs>
                      <linearGradient id="revenueFill" x1="0" x2="0" y1="0" y2="1">
                        <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.28} />
                        <stop offset="95%" stopColor="var(--primary)" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="date" tickLine={false} axisLine={false} />
                    <YAxis tickLine={false} axisLine={false} />
                    <Tooltip formatter={(value) => money.format(Number(value))} />
                    <Area type="monotone" dataKey="sales" stroke="var(--primary)" fill="url(#revenueFill)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <EmptyState
                compact
                className="h-56"
                icon={ChartNoAxesCombined}
                title={t("noRevenueTitle")}
                description={t("noRevenueData")}
              />
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>{t("topSellingItems")}</CardTitle></CardHeader>
          <CardContent>
            {data?.topSellingItems?.length ? (
              <ul className="space-y-4">
                {data.topSellingItems.map((item, index) => (
                  <li key={item.id ?? item.name} className="flex items-center justify-between gap-3">
                    <span className="flex min-w-0 items-center gap-3">
                      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-muted text-xs">{index + 1}</span>
                      <span className="truncate text-sm font-medium">{item.name}</span>
                    </span>
                    <span className="shrink-0 text-sm text-muted-foreground">{t("itemsSold", { count: number.format(item.quantitySold || 0) })}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState
                compact
                icon={UtensilsCrossed}
                title={t("noTopItems")}
                description={empty("topItemsEmptyDescription")}
              />
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
