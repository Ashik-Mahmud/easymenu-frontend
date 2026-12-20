"use client";

import type { ProfitLossSummary } from "@/types/accounting.types";
import { useTranslations } from "next-intl";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface SalaryBreakdownCardProps {
  data: ProfitLossSummary;
  money: Intl.NumberFormat;
  number: Intl.NumberFormat;
}

function SalaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-border/40 py-2.5 last:border-0">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="shrink-0 text-sm tabular-nums">{value}</span>
    </div>
  );
}

export function SalaryBreakdownCard({ data, money, number }: SalaryBreakdownCardProps) {
  const t = useTranslations("modules.profitLoss.summary");
  const salary = data?.salaryBreakdown;

  return (
    <Card className="rounded-2xl border border-border/70 bg-card shadow-none ring-0">
      <CardHeader>
        <CardTitle>{t("salaryBreakdownTitle")}</CardTitle>
      </CardHeader>
      <CardContent>
        <SalaryRow label={t("baseSalaries")} value={money.format(salary?.baseAmount ?? 0)} />
        <SalaryRow label={t("bonuses")} value={money.format(salary?.bonus ?? 0)} />
        <SalaryRow label={t("deductions")} value={money.format(-(salary?.deduction ?? 0))} />
        <div className="mt-1 flex items-baseline justify-between gap-4 pt-2">
          <span className="text-sm font-semibold">{t("totalPaid")}</span>
          <span className="shrink-0 text-sm font-semibold tabular-nums">
            {money.format(salary?.totalPaid ?? 0)}
          </span>
        </div>
        <p className="mt-1 text-xs text-muted-foreground">
          {t("paymentsCaption", { count: number.format(salary?.paymentCount ?? 0) })}
        </p>
      </CardContent>
    </Card>
  );
}
