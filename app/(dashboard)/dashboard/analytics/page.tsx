"use client";

import { EmptyState } from "@/components/shared/empty-state";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { api } from "@/lib/api";
import { useAuthStore } from "@/stores/auth.store";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Activity, ChartNoAxesCombined, ClipboardList, Table2, UtensilsCrossed } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

interface AnalyticsData {
  todaySales?: number;
  totalSales?: number;
  todayOrders?: number;
  todayOrdersCount?: number;
  activeOrdersCount?: number;
  tablesSummary?: { occupied: number; total: number };
  topSellingItems?: Array<{ id?: string; name: string; quantitySold: number; sales?: number }>;
  revenueTrend?: Array<{ date: string; revenue: number }>;
}

export default function AnalyticsPage() {
  const t = useTranslations("modules.analytics");
  const labels = useTranslations("management");
  const empty = useTranslations("emptyState");
  const locale = useLocale();
  const { isHydrated, accessToken } = useAuthStore();
  const [days, setDays] = useState<7 | 30 | 90>(7);
  const query = useQuery({
    queryKey: ["dashboard-analytics", days],
    enabled: isHydrated && Boolean(accessToken),
    placeholderData: keepPreviousData,
    queryFn: async () => (await api.get<AnalyticsData>("/dashboard/overview", { params: { days } })).data,
  });
  const data = query.data;
  const number = new Intl.NumberFormat(locale === "bn" ? "bn-BD" : "en-BD");
  const money = new Intl.NumberFormat(locale === "bn" ? "bn-BD" : "en-BD", { style: "currency", currency: "BDT", maximumFractionDigits: 0 });
  const stats = [
    { title: labels("totalSales"), value: money.format(data?.totalSales ?? data?.todaySales ?? 0), icon: Activity },
    { title: labels("orders"), value: number.format(data?.todayOrdersCount ?? 0), icon: ClipboardList },
    { title: labels("activeOrders"), value: number.format(data?.activeOrdersCount ?? 0), icon: Activity },
    { title: labels("tablesOccupied"), value: `${number.format(data?.tablesSummary?.occupied ?? 0)} / ${number.format(data?.tablesSummary?.total ?? 0)}`, icon: Table2 },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="text-2xl font-semibold">{t("title")}</h1><p className="mt-1 text-sm text-muted-foreground">{t("description")}</p></div>
        <div className="flex gap-1 rounded-lg border p-1" aria-label={labels("analyticsRange")}>
          {([7, 30, 90] as const).map((range) => <Button key={range} type="button" size="sm" variant={days === range ? "destructive" : "ghost"} onClick={() => setDays(range)}>{labels(`days.${range}`)}</Button>)}
        </div>
      </div>
      {query.isError && <Alert variant="destructive"><AlertTitle>{labels("loadFailed")}</AlertTitle><AlertDescription>{t("loadErrorDescription")}</AlertDescription></Alert>}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(({ title, value, icon: Icon }) => <Card key={title}><CardHeader className="flex flex-row items-center justify-between pb-2"><CardTitle className="text-sm font-medium">{title}</CardTitle><Icon className="size-4 text-muted-foreground" /></CardHeader><CardContent><p className="text-2xl font-semibold font-mono">{value}</p></CardContent></Card>)}
      </div>
      <div className="grid gap-4 xl:grid-cols-[1.6fr_1fr]">
        <Card>
          <CardHeader><CardTitle>{labels("revenueTrend")}</CardTitle></CardHeader>
          <CardContent>
            {data?.revenueTrend?.length ? <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data.revenueTrend} margin={{ left: 8, right: 12, top: 8 }}>
                  <defs><linearGradient id="analyticsRevenueFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="var(--primary)" stopOpacity={0.28} /><stop offset="95%" stopColor="var(--primary)" stopOpacity={0} /></linearGradient></defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="date" tickLine={false} axisLine={false} />
                  <YAxis tickFormatter={(value: number) => money.format(value)} tickLine={false} axisLine={false} />
                  <Tooltip formatter={(value) => money.format(Number(value ?? 0))} />
                  <Area type="monotone" dataKey="sales" stroke="var(--primary)" fill="url(#analyticsRevenueFill)" />
                </AreaChart>
              </ResponsiveContainer>
            </div> : <EmptyState compact icon={ChartNoAxesCombined} title={empty("revenueEmptyTitle")} description={empty("revenueEmptyDescription")} />}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>{labels("topSellingItems")}</CardTitle></CardHeader>
          <CardContent>
            {data?.topSellingItems?.length ? <ul className="space-y-3">{data.topSellingItems.map((item, index) => <li key={item.id ?? item.name} className="flex items-center justify-between gap-3"><span className="flex min-w-0 items-center gap-3"><span className="grid size-8 shrink-0 place-items-center rounded-full bg-muted text-xs">{index + 1}</span><span className="truncate text-sm font-medium">{item.name}</span></span><span className="shrink-0 text-sm text-muted-foreground">{labels("itemsSold", { count: number.format(item?.quantitySold || 0) })}</span></li>)}</ul> : <EmptyState compact icon={UtensilsCrossed} title={empty("menuEmptyTitle")} description={empty("topItemsEmptyDescription")} />}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
