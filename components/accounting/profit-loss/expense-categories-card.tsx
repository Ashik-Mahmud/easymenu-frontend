"use client";

import type { ProfitLossSummary } from "@/types/accounting.types";
import { useTranslations } from "next-intl";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface ExpenseCategoriesCardProps {
  data: ProfitLossSummary;
  money: Intl.NumberFormat;
  number: Intl.NumberFormat;
}

export function ExpenseCategoriesCard({ data, money, number }: ExpenseCategoriesCardProps) {
  const t = useTranslations("modules.profitLoss.summary");
  const labels = useTranslations("management");
  const categories = data?.expenseBreakdown?.byCategory ?? [];
  const totalExpenses = data?.totalExpenses ?? 0;
  const knownCategories: Record<string, string> = {
    Groceries: labels("expenseCategory.Groceries"),
    Utility: labels("expenseCategory.Utility"),
    Rent: labels("expenseCategory.Rent"),
    Other: labels("expenseCategory.Other"),
  };

  return (
    <Card className="rounded-2xl border border-border/70 bg-card shadow-none ring-0">
      <CardHeader>
        <CardTitle>{t("expenseCategoriesTitle")}</CardTitle>
      </CardHeader>
      <CardContent>
        {categories.length === 0 ? (
          <p className="py-2 text-sm text-muted-foreground">{t("noExpenseCategories")}</p>
        ) : (
          <ul className="space-y-4">
            {categories.map((item) => {
              const amount = item?.amount ?? 0;
              const share = totalExpenses > 0 ? (amount / totalExpenses) * 100 : 0;
              const percentage = Math.min(100, Math.max(0, share));
              return (
                <li key={item.category}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">
                        {knownCategories[item.category] ?? item.category}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {t("entriesCaption", { count: number.format(item?.count ?? 0) })}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-sm font-medium tabular-nums">{money.format(amount)}</p>
                      <p className="text-xs text-muted-foreground tabular-nums">
                        {t("expenseShare", { value: number.format(share) })}
                      </p>
                    </div>
                  </div>
                  <div
                    className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted"
                    role="progressbar"
                    aria-label={`${knownCategories[item.category] ?? item.category} ${t("expenseShare", { value: number.format(share) })}`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={percentage}
                  >
                    <div className="h-full rounded-full bg-foreground/75" style={{ width: `${percentage}%` }} />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
