"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { ProfitLossSummary } from "@/types/accounting.types";
import { useTranslations } from "next-intl";

interface PnlStatementCardProps {
  data: ProfitLossSummary;
  money: Intl.NumberFormat;
  number: Intl.NumberFormat;
}

function StatementRow({
  label,
  value,
  strong = false,
}: {
  label: string;
  value: string;
  strong?: boolean;
}) {
  return (
    <div className={`flex items-baseline justify-between gap-4 border-b border-border/40 py-2.5 last:border-0 ${strong ? "font-semibold text-foreground" : "text-muted-foreground"}`}>
      <span>{label}</span>
      <span className="shrink-0 text-right tabular-nums text-foreground font-mono">{value}</span>
    </div>
  );
}

export function PnlStatementCard({ data, money, number }: PnlStatementCardProps) {
  const labels = useTranslations("management");
  const t = useTranslations("modules.profitLoss.summary");
  const isProfitable = (data?.netProfit ?? 0) >= 0;
  const profitColor = isProfitable ? "text-emerald-700 dark:text-emerald-300" : "text-rose-700 dark:text-rose-300";

  return (
    <Card className="h-full rounded-2xl border border-border/70 bg-card shadow-none ring-0">
      <CardHeader>
        <CardTitle>{t("statementTitle")}</CardTitle>
      </CardHeader>
      <CardContent>
        <section aria-label={t("revenue")} className="mb-4">
          <h3 className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{t("revenue")}</h3>
          <StatementRow label={t("grossSales")} value={money.format(data?.salesBreakdown?.grossSales ?? 0)} />
          <StatementRow label={t("discounts")} value={money.format(-(data?.salesBreakdown?.totalDiscount ?? 0))} />
          <StatementRow label={t("vatCollected")} value={money.format(-(data?.salesBreakdown?.totalVat ?? 0))} />
          <StatementRow
            label={t("netSalesExclVat")}
            value={money.format(data?.salesBreakdown?.netSalesExclVat ?? 0)}
            strong
          />
        </section>
        <section aria-label={t("outflows")} className="mb-4">
          <h3 className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{t("outflows")}</h3>
          <StatementRow label={t("operatingExpenses")} value={money.format(data?.totalExpenses ?? 0)} />
          <StatementRow label={t("staffSalariesPaid")} value={money.format(data?.totalSalariesPaid ?? 0)} />
          <StatementRow label={t("totalOutflow")} value={money.format(data?.totalOutflow ?? 0)} strong />
        </section>
        <section aria-label={t("bottomLine")}>
          <h3 className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{t("bottomLine")}</h3>
          <div className={`flex items-center justify-between gap-4 rounded-lg px-3 py-3 ${isProfitable ? "bg-emerald-500/5" : "bg-rose-500/5"}`}>
            <span className={`font-semibold ${profitColor}`}>{labels(isProfitable ? "netProfit" : "netLoss")}</span>
            <span className="text-right">
              <span className={`block font-semibold tabular-nums ${profitColor}`}>
                {money.format(data?.netProfit ?? 0)}
              </span>
              <span className={`text-xs tabular-nums ${profitColor}`}>
                {t("profitMarginValue", { value: number.format(data?.profitMargin ?? 0) })}
              </span>
            </span>
          </div>
        </section>
        <p className="mt-4 border-t border-border/40 pt-3 text-xs text-muted-foreground">
          {t("unpaidPending", {
            amount: money.format(data?.salesBreakdown?.unpaidAmount ?? 0),
            count: number.format(data?.salesBreakdown?.unpaidOrderCount ?? 0),
          })}
        </p>
      </CardContent>
    </Card>
  );
}
