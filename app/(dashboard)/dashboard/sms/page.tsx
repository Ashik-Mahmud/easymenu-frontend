"use client";

import { LoadingCards } from "@/components/dashboard/loading-cards";
import { EmptyState } from "@/components/shared/empty-state";
import { PaginationControls } from "@/components/shared/pagination-controls";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useDebounce } from "@/hooks/use-debounce";
import { useSmsBalance } from "@/hooks/use-sms-balance";
import { api } from "@/lib/api";
import { useAuthStore } from "@/stores/auth.store";
import { normalizePaginatedResponse } from "@/types/pagination.types";
import type {
    SmsCreditTransactionItem,
    SmsCreditTransactionType,
    SmsLogItem,
    SmsPurpose,
    SmsStatus,
} from "@/types/sms.types";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { MessageSquare, SearchX, Wallet } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";

type Tab = "logs" | "transactions";
type PurposeFilter = "ALL" | SmsPurpose;
type StatusFilter = "ALL" | SmsStatus;
type TypeFilter = "ALL" | SmsCreditTransactionType;

const purposes: PurposeFilter[] = ["ALL", "BILL_RECEIPT", "SALARY_PAID", "OTP", "TEST"];
const statuses: StatusFilter[] = ["ALL", "SENT", "FAILED", "SKIPPED"];
const transactionTypes: TypeFilter[] = [
  "ALL",
  "PLAN_GRANT",
  "ADMIN_TOPUP",
  "DEDUCTION",
  "REFUND",
  "ADJUSTMENT",
];

function formatDate(value: string, locale: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(locale === "bn" ? "bn-BD" : "en-BD", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function StatusBadge({ status, label }: { status: SmsStatus; label: string }) {
  const color =
    status === "SENT"
      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
      : status === "FAILED"
        ? "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300"
        : "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300";
  return <Badge variant="outline" className={color}>{label}</Badge>;
}

export default function SmsPage() {
  const t = useTranslations("sms");
  const empty = useTranslations("emptyState");
  const locale = useLocale();
  const role = useAuthStore((state) => state.user?.role);
  const isHydrated = useAuthStore((state) => state.isHydrated);
  const accessToken = useAuthStore((state) => state.accessToken);
  const balance = useSmsBalance();
  const [activeTab, setActiveTab] = useState<Tab>("logs");
  const [search, setSearch] = useState("");
  const [purpose, setPurpose] = useState<PurposeFilter>("ALL");
  const [status, setStatus] = useState<StatusFilter>("ALL");
  const [transactionType, setTransactionType] = useState<TypeFilter>("ALL");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const debouncedSearch = useDebounce(search);
  const logsQuery = useQuery({
    queryKey: ["sms", "logs", page, limit, debouncedSearch, purpose, status],
    enabled: isHydrated && Boolean(accessToken) && (role === "OWNER" || role === "MANAGER"),
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const params: Record<string, string | number> = { page, limit };
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      if (purpose !== "ALL") params.purpose = purpose;
      if (status !== "ALL") params.status = status;
      const response = await api.get<unknown>("/sms/logs", { params });
      return normalizePaginatedResponse<SmsLogItem>(response.data, page, limit);
    },
  });
  const transactionsQuery = useQuery({
    queryKey: ["sms", "transactions", page, limit, transactionType],
    enabled: isHydrated && Boolean(accessToken) && (role === "OWNER" || role === "MANAGER"),
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const params: Record<string, string | number> = { page, limit };
      if (transactionType !== "ALL") params.type = transactionType;
      const response = await api.get<unknown>("/sms/transactions", { params });
      return normalizePaginatedResponse<SmsCreditTransactionItem>(response.data, page, limit);
    },
  });
  const number = new Intl.NumberFormat(locale === "bn" ? "bn-BD" : "en-BD");
  const money = new Intl.NumberFormat(locale === "bn" ? "bn-BD" : "en-BD", {
    style: "currency",
    currency: "BDT",
    maximumFractionDigits: 2,
  });

  if (role && role !== "OWNER" && role !== "MANAGER") {
    return (
      <Alert variant="destructive">
        <AlertTitle>{t("accessDeniedTitle")}</AlertTitle>
        <AlertDescription>{t("accessDeniedDescription")}</AlertDescription>
      </Alert>
    );
  }

  const logs = logsQuery.data?.items ?? [];
  const transactions = transactionsQuery.data?.items ?? [];
  const logFiltersActive = purpose !== "ALL" || status !== "ALL" || Boolean(search.trim());

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold">{t("title")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("description")}</p>
      </header>

      <div className="grid gap-3 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-3 pb-2">
            <CardTitle className="text-sm font-medium">{t("availableCredits")}</CardTitle>
            <Wallet className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-semibold tabular-nums">
              {balance.isPending || balance.isError ? "—" : number.format(balance.data?.smsCredits ?? 0)}
            </p>
            {balance.isError ? (
              <p role="alert" className="mt-2 text-sm text-destructive">{t("balanceLoadFailed")}</p>
            ) : (balance.data?.smsCredits ?? 0) === 0 && !balance.isPending && !balance.isError ? (
              <p className="mt-2 text-sm text-amber-700 dark:text-amber-300">{t("zeroBalanceNote")}</p>
            ) : null}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center gap-3 pb-2">
            <MessageSquare className="size-4 text-muted-foreground" />
            <CardTitle className="text-sm font-medium">{t("sendingInfoTitle")}</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            {t("sendingInfo")}
          </CardContent>
        </Card>
      </div>

      <div className="flex w-fit max-w-full gap-1 overflow-x-auto rounded-lg border p-1">
        <Button
          type="button"
          size="sm"
          variant={activeTab === "logs" ? "secondary" : "ghost"}
          onClick={() => { setActiveTab("logs"); setPage(1); }}
        >
          {t("logsTab")}
        </Button>
        <Button
          type="button"
          size="sm"
          variant={activeTab === "transactions" ? "secondary" : "ghost"}
          onClick={() => { setActiveTab("transactions"); setPage(1); }}
        >
          {t("transactionsTab")}
        </Button>
      </div>

      {activeTab === "logs" ? (
        <section className="space-y-4">
          <div className="grid gap-2 sm:grid-cols-[minmax(12rem,1fr)_auto_auto]">
            <Input
              value={search}
              onChange={(event) => { setSearch(event.target.value); setPage(1); }}
              placeholder={t("searchLogs")}
              aria-label={t("searchLogs")}
            />
            <select
              aria-label={t("purpose")}
              className="h-9 rounded-lg border border-input bg-background px-2.5 text-sm"
              value={purpose}
              onChange={(event) => { setPurpose(event.target.value as PurposeFilter); setPage(1); }}
            >
              {purposes.map((value) => <option key={value} value={value}>{t(`purposeOptions.${value}`)}</option>)}
            </select>
            <select
              aria-label={t("status")}
              className="h-9 rounded-lg border border-input bg-background px-2.5 text-sm"
              value={status}
              onChange={(event) => { setStatus(event.target.value as StatusFilter); setPage(1); }}
            >
              {statuses.map((value) => <option key={value} value={value}>{t(`statusOptions.${value}`)}</option>)}
            </select>
          </div>

          {logsQuery.isPending ? (
            <LoadingCards count={3} />
          ) : logsQuery.isError ? (
            <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
              {t("logsLoadFailed")}
            </p>
          ) : logs.length ? (
            <>
              <div className="space-y-2 md:hidden">
                {logs.map((log) => (
                  <article key={log.id} className="space-y-2 rounded-xl border bg-card p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-medium tabular-nums">{log.recipientPhone}</span>
                      <StatusBadge status={log.status} label={t(`statusOptions.${log.status}`)} />
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Badge variant="secondary">{t(`purposeOptions.${log.purpose}`)}</Badge>
                      <span className="text-xs text-muted-foreground">{formatDate(log.createdAt, locale)}</span>
                    </div>
                    <p className="wrap-break-word text-sm text-muted-foreground">{log.message}</p>
                    {log.errorMessage && <p className="text-xs text-rose-700 dark:text-rose-300">{log.errorMessage}</p>}
                  </article>
                ))}
              </div>
              <div className="hidden overflow-x-auto rounded-xl border md:block">
                <table className="w-full text-left text-sm">
                  <thead className="bg-muted/50 text-xs text-muted-foreground">
                    <tr>
                      <th className="px-3 py-2 font-medium">{t("recipient")}</th>
                      <th className="px-3 py-2 font-medium">{t("purpose")}</th>
                      <th className="px-3 py-2 font-medium">{t("message")}</th>
                      <th className="px-3 py-2 font-medium">{t("status")}</th>
                      <th className="px-3 py-2 font-medium">{t("date")}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {logs.map((log) => (
                      <tr key={log.id} className="align-top">
                        <td className="px-3 py-3 font-medium tabular-nums">{log.recipientPhone}</td>
                        <td className="px-3 py-3"><Badge variant="secondary">{t(`purposeOptions.${log.purpose}`)}</Badge></td>
                        <td className="max-w-sm px-3 py-3">
                          <p className="wrap-break-word">{log.message}</p>
                          {log.errorMessage && <p className="mt-1 text-xs text-rose-700 dark:text-rose-300">{log.errorMessage}</p>}
                        </td>
                        <td className="px-3 py-3"><StatusBadge status={log.status} label={t(`statusOptions.${log.status}`)} /></td>
                        <td className="whitespace-nowrap px-3 py-3 text-muted-foreground">{formatDate(log.createdAt, locale)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <EmptyState
              icon={logFiltersActive ? SearchX : MessageSquare}
              title={logFiltersActive ? empty("noMatchesTitle") : t("noLogs")}
              description={logFiltersActive ? empty("noMatchesDescription") : t("noLogsDescription")}
              action={logFiltersActive ? {
                label: empty("clearFilters"),
                onClick: () => { setSearch(""); setPurpose("ALL"); setStatus("ALL"); setPage(1); },
              } : undefined}
            />
          )}
          {logsQuery.data && (
            <PaginationControls
              meta={{ ...logsQuery.data.meta, page, limit }}
              onPageChange={setPage}
              onLimitChange={(value) => { setLimit(value); setPage(1); }}
            />
          )}
        </section>
      ) : (
        <section className="space-y-4">
          <select
            aria-label={t("transactionType")}
            className="h-9 rounded-lg border border-input bg-background px-2.5 text-sm"
            value={transactionType}
            onChange={(event) => { setTransactionType(event.target.value as TypeFilter); setPage(1); }}
          >
            {transactionTypes.map((value) => <option key={value} value={value}>{t(`typeOptions.${value}`)}</option>)}
          </select>
          {transactionsQuery.isPending ? (
            <LoadingCards count={3} />
          ) : transactionsQuery.isError ? (
            <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
              {t("transactionsLoadFailed")}
            </p>
          ) : transactions.length ? (
            <>
              <div className="space-y-2 md:hidden">
                {transactions.map((transaction) => {
                  const delta = transaction.type === "DEDUCTION" ? -Math.abs(transaction.amount) : transaction.amount;
                  return <article key={transaction.id} className="space-y-2 rounded-xl border bg-card p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Badge variant="secondary">{t(`typeOptions.${transaction.type}`)}</Badge>
                      <span className={`font-semibold tabular-nums ${delta > 0 ? "text-emerald-700 dark:text-emerald-300" : "text-muted-foreground"}`}>
                        {delta > 0 ? "+" : ""}{number.format(delta)}
                      </span>
                    </div>
                    <div className="flex flex-wrap justify-between gap-2 text-sm">
                      <span>{t("balanceAfter")}: <strong className="tabular-nums">{number.format(transaction.balanceAfter)}</strong></span>
                      <span className="text-muted-foreground">{formatDate(transaction.createdAt, locale)}</span>
                    </div>
                    {(transaction.pricePaid != null || transaction.note) && (
                      <p className="text-xs text-muted-foreground">
                        {transaction.pricePaid != null ? money.format(transaction.pricePaid) : ""}
                        {transaction.pricePaid != null && transaction.note ? " · " : ""}
                        {transaction.note}
                      </p>
                    )}
                  </article>;
                })}
              </div>
              <div className="hidden overflow-x-auto rounded-xl border md:block">
                <table className="w-full text-left text-sm">
                  <thead className="bg-muted/50 text-xs text-muted-foreground">
                    <tr>
                      <th className="px-3 py-2 font-medium">{t("transactionType")}</th>
                      <th className="px-3 py-2 font-medium">{t("creditChange")}</th>
                      <th className="px-3 py-2 font-medium">{t("balanceAfter")}</th>
                      <th className="px-3 py-2 font-medium">{t("pricePaid")}</th>
                      <th className="px-3 py-2 font-medium">{t("note")}</th>
                      <th className="px-3 py-2 font-medium">{t("date")}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {transactions.map((transaction) => {
                      const delta = transaction.type === "DEDUCTION" ? -Math.abs(transaction.amount) : transaction.amount;
                      return <tr key={transaction.id}>
                        <td className="px-3 py-3"><Badge variant="secondary">{t(`typeOptions.${transaction.type}`)}</Badge></td>
                        <td className={`px-3 py-3 font-semibold tabular-nums ${delta > 0 ? "text-emerald-700 dark:text-emerald-300" : "text-muted-foreground"}`}>
                          {delta > 0 ? "+" : ""}{number.format(delta)}
                        </td>
                        <td className="px-3 py-3 tabular-nums">{number.format(transaction.balanceAfter)}</td>
                        <td className="px-3 py-3 tabular-nums">{transaction.pricePaid != null ? money.format(transaction.pricePaid) : "—"}</td>
                        <td className="max-w-xs wrap-break-word px-3 py-3 text-muted-foreground">{transaction.note || "—"}</td>
                        <td className="whitespace-nowrap px-3 py-3 text-muted-foreground">{formatDate(transaction.createdAt, locale)}</td>
                      </tr>;
                    })}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <EmptyState
              icon={transactionType !== "ALL" ? SearchX : Wallet}
              title={transactionType !== "ALL" ? empty("noMatchesTitle") : t("noTransactions")}
              description={transactionType !== "ALL" ? empty("noMatchesDescription") : t("noTransactionsDescription")}
              action={transactionType !== "ALL" ? {
                label: empty("clearFilters"),
                onClick: () => { setTransactionType("ALL"); setPage(1); },
              } : undefined}
            />
          )}
          {transactionsQuery.data && (
            <PaginationControls
              meta={{ ...transactionsQuery.data.meta, page, limit }}
              onPageChange={setPage}
              onLimitChange={(value) => { setLimit(value); setPage(1); }}
            />
          )}
        </section>
      )}
    </div>
  );
}
