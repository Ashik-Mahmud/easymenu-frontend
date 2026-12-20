"use client";

import type { ProfitLossSummary } from "@/types/accounting.types";
import { useTranslations } from "next-intl";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface PaymentMethodsCardProps {
  data: ProfitLossSummary;
  money: Intl.NumberFormat;
  number: Intl.NumberFormat;
}

export function PaymentMethodsCard({ data, money, number }: PaymentMethodsCardProps) {
  const t = useTranslations("modules.profitLoss.summary");
  const methods = data?.salesBreakdown?.byPaymentMethod ?? [];
  const paidSales = methods.reduce((sum, method) => sum + (method?.amount ?? 0), 0);
  const methodNames: Record<string, string> = {
    CASH: t("paymentMethodNames.CASH"),
    BKASH: t("paymentMethodNames.BKASH"),
    NAGAD: t("paymentMethodNames.NAGAD"),
    CARD: t("paymentMethodNames.CARD"),
  };

  return (
    <Card className="rounded-2xl border border-border/70 bg-card shadow-none ring-0">
      <CardHeader>
        <CardTitle>{t("paymentMethodsTitle")}</CardTitle>
      </CardHeader>
      <CardContent>
        {methods.length === 0 ? (
          <p className="py-2 text-sm text-muted-foreground">{t("noPaymentMethods")}</p>
        ) : (
          <ul className="space-y-4">
            {methods.map((method) => {
              const share = paidSales > 0 ? (method.amount / paidSales) * 100 : 0;
              const percentage = Math.min(100, Math.max(0, share));
              return (
                <li key={method.paymentMethod}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">
                        {methodNames[method.paymentMethod] ?? method.paymentMethod}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {t("ordersCount", { count: number.format(method.orderCount ?? 0) })}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-sm font-medium tabular-nums">{money.format(method.amount ?? 0)}</p>
                      <p className="text-xs text-muted-foreground tabular-nums">
                        {t("paidSalesShare", { value: number.format(share) })}
                      </p>
                    </div>
                  </div>
                  <div
                    className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted"
                    role="progressbar"
                    aria-label={`${methodNames[method.paymentMethod] ?? method.paymentMethod} ${t("paidSalesShare", { value: number.format(share) })}`}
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
