"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { endOfMonth, format, startOfMonth, subDays } from "date-fns";
import { useLocale, useTranslations } from "next-intl";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { DateRangeBar, type DateRange } from "@/components/accounting/profit-loss/date-range-bar";
import { KpiCardsRow } from "@/components/accounting/profit-loss/kpi-cards-row";
import { CashflowChartCard } from "@/components/accounting/profit-loss/cashflow-chart-card";
import { PnlStatementCard } from "@/components/accounting/profit-loss/pnl-statement-card";
import { PaymentMethodsCard } from "@/components/accounting/profit-loss/payment-methods-card";
import { ExpenseCategoriesCard } from "@/components/accounting/profit-loss/expense-categories-card";
import { SalaryBreakdownCard } from "@/components/accounting/profit-loss/salary-breakdown-card";
import { SummarySkeleton } from "@/components/accounting/profit-loss/summary-skeleton";
import { api } from "@/lib/api";
import { useAuthStore } from "@/stores/auth.store";
import type { ProfitLossSummary } from "@/types/accounting.types";

function localDate(date: Date) {
  return format(date, "yyyy-MM-dd");
}

export default function ProfitLossPage() {
  const t = useTranslations("modules.profitLoss");
  const labels = useTranslations("management");
  const locale = useLocale();
  const { isHydrated, accessToken, user } = useAuthStore();
  const [range, setRange] = useState<DateRange>("week");
  const [startDate, setStartDate] = useState(localDate(subDays(new Date(), 6)));
  const [endDate, setEndDate] = useState(localDate(new Date()));
  const today = localDate(new Date());
  const dates = range === "today"
    ? { startDate: today, endDate: today }
    : range === "week"
      ? { startDate: localDate(subDays(new Date(), 6)), endDate: today }
      : range === "month"
        ? { startDate: localDate(startOfMonth(new Date())), endDate: localDate(endOfMonth(new Date())) }
        : { startDate, endDate };
  const query = useQuery({
    queryKey: ["accounting-summary", dates.startDate, dates.endDate],
    enabled: isHydrated && Boolean(accessToken) && user?.role === "OWNER",
    queryFn: async () => (await api.get<ProfitLossSummary>("/accounting/summary", { params: dates })).data,
  });
  const number = new Intl.NumberFormat(locale === "bn" ? "bn-BD" : "en-BD");
  const money = new Intl.NumberFormat(locale === "bn" ? "bn-BD" : "en-BD", {
    style: "currency",
    currency: "BDT",
    maximumFractionDigits: 0,
  });

  if (user?.role && user.role !== "OWNER") {
    return <Alert variant="destructive"><AlertDescription>{labels("ownerOnly")}</AlertDescription></Alert>;
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">{t("title")}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{t("description")}</p>
        </div>
        <DateRangeBar
          range={range}
          onRangeChange={setRange}
          startDate={startDate}
          endDate={endDate}
          onStartDateChange={setStartDate}
          onEndDateChange={setEndDate}
          dataStartDate={query.data?.startDate}
          dataEndDate={query.data?.endDate}
          locale={locale}
        />
      </div>
      {query.isError && (
        <Alert variant="destructive">
          <AlertTitle>{labels("loadFailed")}</AlertTitle>
          <AlertDescription>{t("summary.loadErrorDescription")}</AlertDescription>
        </Alert>
      )}
      {!isHydrated || query.isLoading ? (
        <SummarySkeleton />
      ) : query.data ? (
        <>
          <KpiCardsRow data={query.data} money={money} number={number} />
          <div className="grid gap-4 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <PnlStatementCard data={query.data} money={money} number={number} />
            </div>
            <div className="lg:col-span-7">
              <CashflowChartCard data={query.data} money={money} />
            </div>
          </div>
          <div className="grid gap-4 lg:grid-cols-3">
            <PaymentMethodsCard data={query.data} money={money} number={number} />
            <ExpenseCategoriesCard data={query.data} money={money} number={number} />
            <SalaryBreakdownCard data={query.data} money={money} number={number} />
          </div>
        </>
      ) : null}
    </div>
  );
}
