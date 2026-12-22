"use client";

import { LoadingCards } from "@/components/dashboard/loading-cards";
import { PaginationControls } from "@/components/shared/pagination-controls";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/shared/empty-state";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { SupportContactCard } from "@/components/subscription/support-contact-card";
import { useSmsBalance } from "@/hooks/use-sms-balance";
import { api } from "@/lib/api";
import { useDebounce } from "@/hooks/use-debounce";
import { useAuthStore } from "@/stores/auth.store";
import type { SubscriptionSummary } from "@/types/auth.types";
import { normalizePaginatedResponse } from "@/types/pagination.types";
import { keepPreviousData, useQueries } from "@tanstack/react-query";
import { BadgeDollarSign, Check, Search, SearchX } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import Link from "next/link";

interface CurrentData extends SubscriptionSummary {
  tablesUsed?: number;
  staffUsed?: number;
  planName?: string;
}

interface PlanOption {
  id: string;
  name: string;
  description?: string;
  monthlyPrice?: number;
  yearlyPrice?: number;
  maxTables?: number;
  maxStaff?: number;
  hasAnalytics?: boolean;
  hasInventory?: boolean;
  includedSmsCredits?: number;
}

export default function SubscriptionPage() {
  const t = useTranslations("subscriptionPage");
  const empty = useTranslations("emptyState");
  const locale = useLocale();
  const [yearly, setYearly] = useState(false);
  const [remainingDays, setRemainingDays] = useState<number | null>(null);
  const [planSearch, setPlanSearch] = useState("");
  const [planPage, setPlanPage] = useState(1);
  const [planLimit, setPlanLimit] = useState(10);
  const debouncedPlanSearch = useDebounce(planSearch);
  const isHydrated = useAuthStore((state) => state.isHydrated);
  const accessToken = useAuthStore((state) => state.accessToken);
  const hotelId = useAuthStore((state) => state.user?.hotelId);
  const smsBalance = useSmsBalance();
  const results = useQueries({
    queries: [
      {
        queryKey: ["subscriptions", "current", hotelId],
        queryFn: async () => (await api.get<CurrentData>("/subscriptions/current")).data,
        enabled: isHydrated && Boolean(accessToken),
      },
      {
        queryKey: ["subscriptions", "plans", planPage, planLimit, debouncedPlanSearch],
        queryFn: async () => {
          const params: Record<string, string | number> = { page: planPage, limit: planLimit };
          if (debouncedPlanSearch.trim()) params.search = debouncedPlanSearch.trim();
          const response = await api.get<unknown>("/subscriptions/plans", { params });
          return normalizePaginatedResponse<PlanOption>(response.data, planPage, planLimit);
        },
        enabled: isHydrated && Boolean(accessToken),
        placeholderData: keepPreviousData,
      },
    ],
  });
  const [current, plans] = results;
  const number = new Intl.NumberFormat(locale === "bn" ? "bn-BD" : "en-BD");
  const money = new Intl.NumberFormat(locale === "bn" ? "bn-BD" : "en-BD", {
    style: "currency",
    currency: "BDT",
    maximumFractionDigits: 0,
  });
  const data = current.data;


  useEffect(() => {
    const timer = window.setTimeout(() => {
      setRemainingDays(
        data?.endDate
          ? Math.max(0, Math.ceil((new Date(data.endDate).getTime() - Date.now()) / 86_400_000))
          : null,
      );
    }, 0);
    return () => window.clearTimeout(timer);
  }, [data?.endDate]);

  if (results.some((result) => result.isPending)) {
    return <div className="space-y-6"><h1 className="text-2xl font-semibold">{t("title")}</h1><LoadingCards count={3} /></div>;
  }
  if (current.isError || plans.isError) {
    return (
      <Alert variant="destructive">
        <AlertTitle>{t("loadErrorTitle")}</AlertTitle>
        <AlertDescription>{t("loadErrorDescription")}</AlertDescription>
      </Alert>
    );
  }

  const progress = (used: number | undefined, max: number | undefined) =>
    max && max > 0 ? Math.min(100, Math.round(((used ?? 0) / max) * 100)) : 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">{t("title")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("description")}</p>
      </div>
      <Card>
        <CardHeader className="flex flex-row items-start justify-between gap-4">
          <div>
            <CardTitle>{data?.planName ?? data?.plan?.name ?? t("currentPlan")}</CardTitle>
            <CardDescription className="mt-1">{t("endsIn", { days: remainingDays ?? 0 })}</CardDescription>
          </div>
          <Badge variant={data?.status === "ACTIVE" ? "default" : "secondary"}>
            {t(`status.${data?.status ?? "EXPIRED"}`)}
          </Badge>
        </CardHeader>
        <CardContent className="grid gap-6 sm:grid-cols-2">
          <UsageMeter
            label={t("tableUsage")}
            used={data?.tablesUsed ?? 0}
            max={data?.maxTables ?? data?.plan?.maxTables ?? 0}
            progress={progress(data?.tablesUsed, data?.maxTables ?? data?.plan?.maxTables)}
            number={number}
          />
          <div className="flex items-center rounded-lg border p-3 sm:col-span-2">
            <PlanFeature
              label={data?.plan?.hasInventory ? t("inventoryIncluded") : t("inventoryNotIncluded")}
              included={Boolean(data?.plan?.hasInventory)}
            />
          </div>
          <UsageMeter
            label={t("staffUsage")}
            used={data?.staffUsed ?? 0}
            max={data?.maxStaff ?? data?.plan?.maxStaff ?? 0}
            progress={progress(data?.staffUsed, data?.maxStaff ?? data?.plan?.maxStaff)}
            number={number}
          />
        </CardContent>
      </Card>
      <Link
        href="/dashboard/sms"
        className="flex items-center justify-between gap-4 rounded-xl border bg-card p-4 transition-colors hover:bg-accent/50"
      >
        <div>
          <p className="text-sm font-medium">{t("smsCredits")}</p>
          <p className="mt-1 text-xs text-muted-foreground">{t("smsCreditsDescription")}</p>
        </div>
        <span className="shrink-0 text-2xl font-semibold tabular-nums">
          {smsBalance.isPending ? "—" : number.format(smsBalance.data?.smsCredits ?? 0)}
        </span>
      </Link>
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold">{t("availablePlans")}</h2>
            <p className="text-sm text-muted-foreground">{t("plansDescription")}</p>
          </div>
          <div className="flex rounded-lg border p-1">
            <Button type="button" size="sm" variant={!yearly ? "secondary" : "ghost"} onClick={() => setYearly(false)}>{t("monthly")}</Button>
            <Button type="button" size="sm" variant={yearly ? "secondary" : "ghost"} onClick={() => setYearly(true)}>{t("yearly")}</Button>
          </div>
        </div>
        <div className="relative max-w-sm">
          <Search className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="pl-8"
            value={planSearch}
            onChange={(event) => { setPlanSearch(event.target.value); setPlanPage(1); }}
            placeholder={t("searchPlans")}
          />
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {(plans.data?.items ?? []).map((plan) => (
            <Card key={plan.id} className="flex flex-col">
              <CardHeader>
                <CardTitle>{plan.name}</CardTitle>
                {plan.description && <CardDescription>{plan.description}</CardDescription>}
                <p className="pt-2 text-3xl font-semibold">
                  {money.format((yearly ? plan.yearlyPrice : plan.monthlyPrice) ?? 0)}
                  <span className="text-sm font-normal text-muted-foreground">{yearly ? t("perYear") : t("perMonth")}</span>
                </p>
              </CardHeader>
              <CardContent className="flex-1 space-y-3">
                <PlanFeature label={t("maxTables", { count: number.format(plan.maxTables ?? 0) })} />
                <PlanFeature label={t("maxStaff", { count: number.format(plan.maxStaff ?? 0) })} />
                <PlanFeature label={plan.hasAnalytics ? t("analyticsIncluded") : t("analyticsNotIncluded")} included={Boolean(plan.hasAnalytics)} />
                <PlanFeature
                  label={plan.hasInventory ? t("inventoryIncluded") : t("inventoryNotIncluded")}
                  included={Boolean(plan.hasInventory)}
                />
                {(plan.includedSmsCredits ?? 0) > 0 && (
                  <PlanFeature
                    label={t("includedSmsCredits", { count: number.format(plan.includedSmsCredits ?? 0) })}
                  />
                )}
              </CardContent>
            </Card>
          ))}
          {!plans.data?.items?.length && (
            <EmptyState
              icon={planSearch.trim() ? SearchX : BadgeDollarSign}
              title={planSearch.trim() ? empty("noMatchesTitle") : t("noPlans")}
              description={planSearch.trim() ? empty("noMatchesDescription") : t("noPlansDescription")}
              action={planSearch.trim() ? {
                label: empty("clearFilters"),
                onClick: () => { setPlanSearch(""); setPlanPage(1); },
              } : undefined}
            />
          )}
        </div>
        {plans.data && (
          <PaginationControls
            meta={{ ...plans.data.meta, page: planPage, limit: planLimit }}
            onPageChange={setPlanPage}
            onLimitChange={(nextLimit) => { setPlanLimit(nextLimit); setPlanPage(1); }}
          />
        )}
      </section>
      <SupportContactCard />
    </div>
  );
}

function UsageMeter({
  label,
  used,
  max,
  progress,
  number,
}: {
  label: string;
  used: number;
  max: number;
  progress: number;
  number: Intl.NumberFormat;
}) {
  return (
    <div className="space-y-2">
      <div className="flex justify-between gap-3 text-sm">
        <span>{label}</span>
        <span className="text-muted-foreground">{number.format(used)} / {max ? number.format(max) : "—"}</span>
      </div>
      <Progress value={progress} />
    </div>
  );
}

function PlanFeature({ label, included = true }: { label: string; included?: boolean }) {
  return (
    <p className="flex items-center gap-2 text-sm text-muted-foreground">
      <Check className={`size-4 ${included ? "text-primary" : "text-muted-foreground/40"}`} />
      {label}
    </p>
  );
}
