"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { ProfitLossSummary } from "@/types/accounting.types";
import { useTranslations } from "next-intl";

interface KpiCardsRowProps {
  data: ProfitLossSummary;
  money: Intl.NumberFormat;
  number: Intl.NumberFormat;
}

export function KpiCardsRow({ data, money, number }: KpiCardsRowProps) {
  const labels = useTranslations("management");
  const t = useTranslations("modules.profitLoss.summary");
  const netProfit = data?.netProfit ?? 0;
  const isProfitable = netProfit >= 0;
  const cards = [
    {
      title: labels("totalSales"),
      value: money.format(data?.totalSales ?? 0),
      caption: t("salesCaption", {
        count: number.format(data?.salesBreakdown?.orderCount ?? 0),
        amount: money.format(data?.salesBreakdown?.averageOrderValue ?? 0),
      }),
    },
    {
      title: labels("totalExpenses"),
      value: money.format(data?.totalExpenses ?? 0),
      caption: t("entriesCaption", { count: number.format(data?.expenseBreakdown?.count ?? 0) }),
    },
    {
      title: labels("totalSalariesPaid"),
      value: money.format(data?.totalSalariesPaid ?? 0),
      caption: t("paymentsCaption", { count: number.format(data?.salaryBreakdown?.paymentCount ?? 0) }),
    },
  ];

  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map(({ title, value, caption }) => (
        <Card key={title} className="rounded-2xl border border-border/70 bg-card shadow-none ring-0">
          <CardHeader className="pb-1">
            <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold tabular-nums font-mono">{value}</p>
            <p className="mt-1 truncate text-sm text-muted-foreground tabular-nums">{caption}</p>
          </CardContent>
        </Card>
      ))}
      <Card className="rounded-2xl border border-border/70 bg-card shadow-none ring-0">
        <CardHeader className="pb-1">
          <CardTitle className="text-sm font-medium text-muted-foreground">{labels(isProfitable ? "netProfit" : "netLoss")}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap items-center gap-2">
            <p className={`text-2xl font-semibold tabular-nums font-mono ${isProfitable ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}`}>
              {money.format(netProfit)}
            </p>
            <span className={`rounded-full px-2 py-0.5 text-xs font-medium tabular-nums ${isProfitable ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" : "bg-rose-500/10 text-rose-700 dark:text-rose-300"}`}>
              {t("profitMarginValue", { value: number.format(data?.profitMargin ?? 0) })}
            </span>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">{t("netProfitCaption")}</p>
        </CardContent>
      </Card>
    </div>
  );
}
