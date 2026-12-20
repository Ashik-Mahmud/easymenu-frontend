"use client";

import type { ProfitLossSummary } from "@/types/accounting.types";
import { useTranslations } from "next-intl";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface CashflowChartCardProps {
  data: ProfitLossSummary;
  money: Intl.NumberFormat;
}

export function CashflowChartCard({ data, money }: CashflowChartCardProps) {
  const labels = useTranslations("management");
  const t = useTranslations("modules.profitLoss.summary");
  const chartData = [
    { name: t("sales"), amount: data?.totalSales ?? 0 },
    { name: t("totalOutflow"), amount: data?.totalOutflow ?? 0 },
    { name: labels("totalExpenses"), amount: data?.totalExpenses ?? 0 },
    { name: labels("totalSalariesPaid"), amount: data?.totalSalariesPaid ?? 0 },
    { name: labels("netProfit"), amount: data?.netProfit ?? 0 },
  ];

  return (
    <Card className="h-full rounded-2xl border border-border/70 bg-card shadow-none ring-0">
      <CardHeader>
        <CardTitle>{t("cashflowTitle")}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 8, right: 12, left: 8, bottom: 8 }}>
              <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
              <XAxis
                dataKey="name"
                tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                angle={-18}
                textAnchor="end"
                height={64}
              />
              <YAxis
                tickFormatter={(value: number) => money.format(value)}
                tick={{ fill: "var(--muted-foreground)", fontSize: 11, fontVariant: "tabular-nums" }}
                tickLine={false}
                axisLine={false}
                width={84}
              />
              <Tooltip
                formatter={(value) => money.format(Number(value ?? 0))}
                contentStyle={{
                  backgroundColor: "var(--popover)",
                  border: "1px solid var(--border)",
                  borderRadius: "0.75rem",
                  color: "var(--popover-foreground)",
                  fontVariantNumeric: "tabular-nums",
                }}
                labelStyle={{ color: "var(--popover-foreground)" }}
                itemStyle={{ color: "var(--popover-foreground)" }}
              />
              <Bar dataKey="amount" fill="var(--foreground)" fillOpacity={0.78} radius={[5, 5, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
