"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { endOfMonth, format, startOfMonth, subDays } from "date-fns";
import { useLocale, useTranslations } from "next-intl";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";
import { useAuthStore } from "@/stores/auth.store";

interface ProfitLoss {
  totalSales: number;
  totalExpenses: number;
  totalSalariesPaid: number;
  netProfit: number;
}

function localDate(date: Date) {
  return format(date, "yyyy-MM-dd");
}

export default function ProfitLossPage() {
  const t = useTranslations("modules.profitLoss");
  const labels = useTranslations("management");
  const locale = useLocale();
  const { isHydrated, accessToken, user } = useAuthStore();
  const [range, setRange] = useState<"today" | "week" | "month" | "custom">("week");
  const [startDate, setStartDate] = useState(localDate(subDays(new Date(), 6)));
  const [endDate, setEndDate] = useState(localDate(new Date()));
  const dates = range === "today"
    ? { startDate: localDate(new Date()), endDate: localDate(new Date()) }
    : range === "week"
      ? { startDate: localDate(subDays(new Date(), 6)), endDate: localDate(new Date()) }
      : range === "month"
        ? { startDate: localDate(startOfMonth(new Date())), endDate: localDate(endOfMonth(new Date())) }
        : { startDate, endDate };
  const query = useQuery({
    queryKey: ["accounting-summary", dates.startDate, dates.endDate],
    enabled: isHydrated && Boolean(accessToken) && user?.role === "OWNER",
    queryFn: async () => (await api.get<ProfitLoss>("/accounting/summary", { params: dates })).data,
  });
  const money = new Intl.NumberFormat(locale === "bn" ? "bn-BD" : "en-BD", { style: "currency", currency: "BDT", maximumFractionDigits: 0 });
  const data = query.data ?? { totalSales: 0, totalExpenses: 0, totalSalariesPaid: 0, netProfit: 0 };
  const chartData = [
    { name: labels("totalSales"), amount: data.totalSales },
    { name: labels("totalExpenses"), amount: data.totalExpenses },
    { name: labels("totalSalariesPaid"), amount: data.totalSalariesPaid },
    { name: labels("netProfit"), amount: data.netProfit },
  ];

  if (user?.role && user.role !== "OWNER") {
    return <Alert variant="destructive"><AlertDescription>{labels("ownerOnly")}</AlertDescription></Alert>;
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold">{t("title")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("description")}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {(["today", "week", "month", "custom"] as const).map((value) => (
          <Button key={value} type="button" size="sm" variant={range === value ? "default" : "outline"} onClick={() => setRange(value)}>{labels(`range.${value}`)}</Button>
        ))}
        {range === "custom" && <>
          <Input aria-label={labels("startDate")} className="w-auto" type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} />
          <Input aria-label={labels("endDate")} className="w-auto" type="date" value={endDate} onChange={(event) => setEndDate(event.target.value)} />
        </>}
      </div>
      {query.isError && <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">{labels("loadFailed")}</p>}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard title={labels("totalSales")} value={money.format(data.totalSales)} className="text-emerald-600 dark:text-emerald-400" />
        <SummaryCard title={labels("totalExpenses")} value={money.format(data.totalExpenses)} />
        <SummaryCard title={labels("totalSalariesPaid")} value={money.format(data.totalSalariesPaid)} />
        <SummaryCard title={labels("netProfit")} value={money.format(data.netProfit)} className={data.netProfit >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"} />
      </div>
      <Card>
        <CardHeader><CardTitle>{labels("profitLossChart")}</CardTitle></CardHeader>
        <CardContent>
          <div className="h-72 w-full">
            {!query.isError && (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 8, right: 12, left: 8, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                  <YAxis tickFormatter={(value: number) => money.format(value)} tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(value) => money.format(Number(value ?? 0))} />
                  <Bar dataKey="amount" fill="var(--primary)" radius={[5, 5, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function SummaryCard({ title, value, className }: { title: string; value: string; className?: string }) {
  return <Card><CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle></CardHeader><CardContent><p className={`text-xl font-semibold ${className ?? ""}`}>{value}</p></CardContent></Card>;
}
