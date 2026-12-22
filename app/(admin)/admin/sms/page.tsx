"use client";

import { LoadingCards } from "@/components/dashboard/loading-cards";
import { EmptyState } from "@/components/shared/empty-state";
import { PaginationControls } from "@/components/shared/pagination-controls";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useDebounce } from "@/hooks/use-debounce";
import { api } from "@/lib/api";
import { useAuthStore } from "@/stores/auth.store";
import { normalizePaginatedResponse } from "@/types/pagination.types";
import type {
    SmsCreditTransactionItem,
    SmsCreditTransactionType,
    SmsGatewayBalanceResponse,
    SmsLogItem,
    SmsPurpose,
    SmsStatus,
} from "@/types/sms.types";
import { keepPreviousData, useMutation, useQuery } from "@tanstack/react-query";
import { Activity, Building2, CircleDollarSign, MessageSquare, RefreshCw, Search, SearchX, Send } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";

type TransactionType = SmsCreditTransactionType;
type SmsTab = "logs" | "transactions";

interface HotelOption { id: string; name: string }

const purposes: SmsPurpose[] = ["OTP", "BILL_RECEIPT", "SALARY_PAID", "TEST"];
const statuses: SmsStatus[] = ["SENT", "FAILED", "SKIPPED"];
const transactionTypes: TransactionType[] = ["PLAN_GRANT", "ADMIN_TOPUP", "DEDUCTION", "REFUND", "ADJUSTMENT"];

export default function AdminSmsPage() {
  const t = useTranslations("sms");
  const management = useTranslations("management");
  const empty = useTranslations("emptyState");
  const locale = useLocale();
  const { isHydrated, accessToken } = useAuthStore();
  const [tab, setTab] = useState<SmsTab>("logs");
  const [search, setSearch] = useState("");
  const [hotelId, setHotelId] = useState("ALL");
  const [purpose, setPurpose] = useState("ALL");
  const [status, setStatus] = useState("ALL");
  const [transactionType, setTransactionType] = useState("ALL");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const debouncedSearch = useDebounce(search);

  const gatewayQuery = useQuery({
    queryKey: ["admin-sms-gateway-balance"],
    enabled: isHydrated && Boolean(accessToken),
    queryFn: async () => (await api.get<SmsGatewayBalanceResponse>("/admin/sms/gateway-balance")).data,
  });
  const hotelsQuery = useQuery({
    queryKey: ["admin-sms-hotel-options"],
    enabled: isHydrated && Boolean(accessToken),
    queryFn: async () => {
      const response = await api.get<unknown>("/hotels", { params: { page: 1, limit: 100 } });
      return normalizePaginatedResponse<HotelOption>(response.data, 1, 100).items;
    },
  });
  const logsQuery = useQuery({
    queryKey: ["admin-sms-logs", page, limit, debouncedSearch, hotelId, purpose, status],
    enabled: isHydrated && Boolean(accessToken) && tab === "logs",
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const params: Record<string, string | number> = { page, limit };
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      if (hotelId !== "ALL") params.hotelId = hotelId;
      if (purpose !== "ALL") params.purpose = purpose;
      if (status !== "ALL") params.status = status;
      const response = await api.get<unknown>("/admin/sms/logs", { params });
      return normalizePaginatedResponse<SmsLogItem>(response.data, page, limit);
    },
  });
  const transactionsQuery = useQuery({
    queryKey: ["admin-sms-transactions", page, limit, hotelId, transactionType],
    enabled: isHydrated && Boolean(accessToken) && tab === "transactions",
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const params: Record<string, string | number> = { page, limit };
      if (hotelId !== "ALL") params.hotelId = hotelId;
      if (transactionType !== "ALL") params.type = transactionType;
      const response = await api.get<unknown>("/admin/sms/transactions", { params });
      return normalizePaginatedResponse<SmsCreditTransactionItem>(response.data, page, limit);
    },
  });
  const testSms = useMutation({
    mutationFn: () => api.post("/admin/sms/test", {
      phone: phone.trim(),
      ...(message.trim() ? { message: message.trim() } : {}),
    }),
    onSuccess: () => {
      toast.success(t("admin.testSmsSent"));
      setPhone("");
      setMessage("");
    },
    onError: () => toast.error(t("admin.testSmsFailed")),
  });

  const dateTime = (value: string) => new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
  const money = new Intl.NumberFormat(locale === "bn" ? "bn-BD" : "en-BD", { style: "currency", currency: "BDT", maximumFractionDigits: 2 });
  const hasLogFilters = Boolean(search.trim() || hotelId !== "ALL" || purpose !== "ALL" || status !== "ALL");
  const hasTransactionFilters = hotelId !== "ALL" || transactionType !== "ALL";
  const clearLogFilters = () => { setSearch(""); setHotelId("ALL"); setPurpose("ALL"); setStatus("ALL"); setPage(1); };
  const clearTransactionFilters = () => { setHotelId("ALL"); setTransactionType("ALL"); setPage(1); };
  const updateTab = (nextTab: SmsTab) => {
    setTab(nextTab);
    setPage(1);
  };
  const getHotelName = (item: { hotel?: { name?: string } | null; hotelId?: string }) =>
    item.hotel?.name ?? hotelsQuery.data?.find((hotel) => hotel.id === item.hotelId)?.name ?? item.hotelId ?? t("admin.unknownHotel");

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold">{t("admin.title")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("admin.description")}</p>
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-3 pb-2">
            <CardTitle className="flex items-center gap-2 text-base"><CircleDollarSign className="size-4 text-primary" />{t("admin.gatewayBalance")}</CardTitle>
            <Button type="button" size="sm" variant="outline" disabled={gatewayQuery.isFetching} onClick={() => void gatewayQuery.refetch()}>
              <RefreshCw className={gatewayQuery.isFetching ? "animate-spin" : ""} />{t("admin.refresh")}
            </Button>
          </CardHeader>
          <CardContent>
            {gatewayQuery.isError || (gatewayQuery.data && !gatewayQuery.data.ok)
              ? <p role="alert" className="text-sm text-destructive">{t("admin.gatewayBalanceUnavailable")}</p>
              : <p className="text-3xl font-semibold tabular-nums">{gatewayQuery.data?.balance ?? "—"}</p>}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-base"><Send className="size-4 text-primary" />{t("admin.testSms")}</CardTitle></CardHeader>
          <CardContent>
            <form className="grid gap-2 sm:grid-cols-[1fr_1.5fr_auto]" onSubmit={(event) => { event.preventDefault(); testSms.mutate(); }}>
              <Input aria-label={t("admin.phone")} type="tel" required value={phone} placeholder={t("admin.phone")} onChange={(event) => setPhone(event.target.value)} />
              <Input aria-label={t("admin.message")} maxLength={160} pattern="[\x00-\x7F]*" value={message} placeholder={t("admin.messageOptional")} onChange={(event) => setMessage(event.target.value)} />
              <Button type="submit" disabled={testSms.isPending || !phone.trim()}><Send />{testSms.isPending ? t("admin.sending") : t("admin.sendTestSms")}</Button>
            </form>
            <p className="mt-2 text-xs text-muted-foreground">{t("admin.testMessageHelp")}</p>
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-wrap gap-2 border-b pb-2" role="tablist" aria-label={t("admin.tabsLabel")}>
        <Button type="button" role="tab" aria-selected={tab === "logs"} variant={tab === "logs" ? "secondary" : "ghost"} onClick={() => updateTab("logs")}><MessageSquare />{t("admin.logs")}</Button>
        <Button type="button" role="tab" aria-selected={tab === "transactions"} variant={tab === "transactions" ? "secondary" : "ghost"} onClick={() => updateTab("transactions")}><Activity />{t("admin.transactions")}</Button>
      </div>

      {tab === "logs" ? <>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative min-w-0">
            <Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input className="pl-8" value={search} placeholder={t("admin.searchLogs")} onChange={(event) => { setSearch(event.target.value); setPage(1); }} />
          </div>
          <select aria-label={t("admin.hotel")} className="h-9 rounded-lg border border-input bg-background px-2.5 text-sm" value={hotelId} onChange={(event) => { setHotelId(event.target.value); setPage(1); }}>
            <option value="ALL">{t("admin.allHotels")}</option>
            {(hotelsQuery.data ?? []).map((hotel) => <option key={hotel.id} value={hotel.id}>{hotel.name}</option>)}
          </select>
          <select aria-label={t("admin.purpose")} className="h-9 rounded-lg border border-input bg-background px-2.5 text-sm" value={purpose} onChange={(event) => { setPurpose(event.target.value); setPage(1); }}>
            <option value="ALL">{t("admin.allPurposes")}</option>
            {purposes.map((value) => <option key={value} value={value}>{t(`admin.purposes.${value}`)}</option>)}
          </select>
          <select aria-label={t("admin.status")} className="h-9 rounded-lg border border-input bg-background px-2.5 text-sm" value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}>
            <option value="ALL">{t("admin.allStatuses")}</option>
            {statuses.map((value) => <option key={value} value={value}>{t(`admin.statuses.${value}`)}</option>)}
          </select>
        </div>
        {logsQuery.isError
          ? <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">{management("loadFailed")}</p>
          : logsQuery.isPending
            ? <LoadingCards count={3} />
            : <div className="space-y-3">
            {(logsQuery.data?.items ?? []).map((log) => <Card key={log.id}>
              <CardContent className="grid gap-3 pt-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2"><span className="font-medium">{log.recipientPhone}</span><Badge variant="outline">{t(`admin.purposes.${log.purpose}`)}</Badge><Badge variant={log.status === "SENT" ? "secondary" : log.status === "FAILED" ? "destructive" : "outline"}>{t(`admin.statuses.${log.status}`)}</Badge></div>
                  <p className="text-xs text-muted-foreground">{getHotelName(log)} · {dateTime(log.createdAt)}</p>
                  <p className="wrap-break-word text-sm text-muted-foreground">{log.message}</p>
                  {log.errorMessage && <p className="text-xs text-destructive">{log.errorMessage}</p>}
                </div>
                {log.providerResponse && <p className="break-all text-xs text-muted-foreground sm:max-w-56">{log.providerResponse}</p>}
              </CardContent>
            </Card>)}
            {!logsQuery.data?.items.length && <EmptyState icon={hasLogFilters ? SearchX : MessageSquare} title={hasLogFilters ? empty("noMatchesTitle") : t("admin.noLogs")} description={hasLogFilters ? empty("noMatchesDescription") : t("admin.noLogsDescription")} action={hasLogFilters ? { label: empty("clearFilters"), onClick: clearLogFilters } : undefined} />}
          </div>}
        {logsQuery.data && <PaginationControls meta={{ ...logsQuery.data.meta, page, limit }} onPageChange={setPage} onLimitChange={(value) => { setLimit(value); setPage(1); }} />}
      </> : <>
        <div className="grid gap-2 sm:grid-cols-2">
          <select aria-label={t("admin.hotel")} className="h-9 rounded-lg border border-input bg-background px-2.5 text-sm" value={hotelId} onChange={(event) => { setHotelId(event.target.value); setPage(1); }}>
            <option value="ALL">{t("admin.allHotels")}</option>
            {(hotelsQuery.data ?? []).map((hotel) => <option key={hotel.id} value={hotel.id}>{hotel.name}</option>)}
          </select>
          <select aria-label={t("admin.transactionType")} className="h-9 rounded-lg border border-input bg-background px-2.5 text-sm" value={transactionType} onChange={(event) => { setTransactionType(event.target.value); setPage(1); }}>
            <option value="ALL">{t("admin.allTransactionTypes")}</option>
            {transactionTypes.map((value) => <option key={value} value={value}>{t(`admin.transactionTypes.${value}`)}</option>)}
          </select>
        </div>
        {transactionsQuery.isError
          ? <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">{management("loadFailed")}</p>
          : transactionsQuery.isPending
            ? <LoadingCards count={3} />
            : <div className="space-y-3">
            {(transactionsQuery.data?.items ?? []).map((transaction) => {
              const delta = transaction.type === "DEDUCTION" ? -Math.abs(transaction.amount) : transaction.amount;
              return <Card key={transaction.id}>
                <CardContent className="flex flex-wrap items-start justify-between gap-3 pt-4">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2"><Badge variant={transaction.type === "DEDUCTION" ? "outline" : "secondary"}>{t(`admin.transactionTypes.${transaction.type}`)}</Badge><span className={`font-semibold tabular-nums ${delta > 0 ? "text-emerald-600 dark:text-emerald-400" : "text-muted-foreground"}`}>{delta > 0 ? "+" : ""}{delta}</span></div>
                    <p className="text-xs text-muted-foreground">{getHotelName(transaction)} · {dateTime(transaction.createdAt)}</p>
                    {transaction.note && <p className="text-sm text-muted-foreground">{transaction.note}</p>}
                  </div>
                  <div className="text-right text-sm"><p>{t("admin.balanceAfter")}: <strong className="tabular-nums">{transaction.balanceAfter}</strong></p>{transaction.pricePaid != null && <p className="text-muted-foreground">{t("admin.pricePaid")}: {money.format(transaction.pricePaid)}</p>}</div>
                </CardContent>
              </Card>;
            })}
            {!transactionsQuery.data?.items.length && <EmptyState icon={hasTransactionFilters ? SearchX : Building2} title={hasTransactionFilters ? empty("noMatchesTitle") : t("admin.noTransactions")} description={hasTransactionFilters ? empty("noMatchesDescription") : t("admin.noTransactionsDescription")} action={hasTransactionFilters ? { label: empty("clearFilters"), onClick: clearTransactionFilters } : undefined} />}
          </div>}
        {transactionsQuery.data && <PaginationControls meta={{ ...transactionsQuery.data.meta, page, limit }} onPageChange={setPage} onLimitChange={(value) => { setLimit(value); setPage(1); }} />}
      </>}
    </div>
  );
}
