"use client";

import { EmptyState } from "@/components/shared/empty-state";
import { PaginationControls } from "@/components/shared/pagination-controls";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useDebounce } from "@/hooks/use-debounce";
import { api } from "@/lib/api";
import { useAuthStore } from "@/stores/auth.store";
import { normalizePaginatedResponse } from "@/types/pagination.types";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Activity, Search, SearchX } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";

interface ActivityLog {
  id: string;
  user?: { id?: string; name?: string; phone?: string } | null;
  userName?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  createdAt: string;
  ipAddress?: string | null;
  details?: unknown;
}
interface HotelOption { id: string; name: string }

export function ActivityLogList({ global = false, ownerOnly = false, title, description }: { global?: boolean; ownerOnly?: boolean; title: string; description: string }) {
  const labels = useTranslations("management");
  const shared = useTranslations("shared");
  const empty = useTranslations("emptyState");
  const locale = useLocale();
  const { isHydrated, accessToken, user } = useAuthStore();
  const canAccess = !ownerOnly || user?.role === "OWNER";
  const [search, setSearch] = useState("");
  const [action, setAction] = useState("");
  const [entityType, setEntityType] = useState("");
  const [hotelId, setHotelId] = useState("ALL");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const debouncedSearch = useDebounce(search);
  const hotelsQuery = useQuery({
    queryKey: ["admin-hotel-options"],
    enabled: global && isHydrated && Boolean(accessToken),
    queryFn: async () => {
      const response = await api.get<unknown>("/hotels", { params: { page: 1, limit: 100 } });
      return normalizePaginatedResponse<HotelOption>(response.data, 1, 100).items;
    },
  });
  const query = useQuery({
    queryKey: ["activity-logs", global, page, limit, debouncedSearch, action, entityType, hotelId, startDate, endDate],
    enabled: isHydrated && Boolean(accessToken) && canAccess,
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const params: Record<string, string | number> = { page, limit };
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      if (action.trim()) params.action = action.trim();
      if (entityType.trim()) params.entityType = entityType.trim();
      if (global && hotelId !== "ALL") params.hotelId = hotelId;
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;
      const response = await api.get<unknown>("/activity-logs", { params });
      return normalizePaginatedResponse<ActivityLog>(response.data, page, limit);
    },
  });
  const hasFilters = Boolean(search.trim() || action.trim() || entityType.trim() || startDate || endDate || (global && hotelId !== "ALL"));
  const clearFilters = () => { setSearch(""); setAction(""); setEntityType(""); setHotelId("ALL"); setStartDate(""); setEndDate(""); setPage(1); };

  if (ownerOnly && user?.role && !canAccess) {
    return <Alert variant="destructive"><AlertDescription>{labels("ownerOnly")}</AlertDescription></Alert>;
  }

  return (
    <div className="space-y-5">
      <div><h1 className="text-2xl font-semibold">{title}</h1><p className="mt-1 text-sm text-muted-foreground">{description}</p></div>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        <div className="relative sm:col-span-2 lg:col-span-1"><Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input className="pl-8" value={search} placeholder={shared("search")} onChange={(event) => { setSearch(event.target.value); setPage(1); }} /></div>
        <Input aria-label={labels("action")} placeholder={labels("action")} value={action} onChange={(event) => { setAction(event.target.value); setPage(1); }} />
        <Input aria-label={labels("entityType")} placeholder={labels("entityType")} value={entityType} onChange={(event) => { setEntityType(event.target.value); setPage(1); }} />
        {global && <select aria-label={labels("hotel")} className="h-9 rounded-lg border border-input bg-background px-2.5 text-sm" value={hotelId} onChange={(event) => { setHotelId(event.target.value); setPage(1); }}><option value="ALL">{labels("allHotels")}</option>{(hotelsQuery.data ?? []).map((hotel) => <option key={hotel.id} value={hotel.id}>{hotel.name}</option>)}</select>}
        <Input aria-label={labels("startDate")} type="date" value={startDate} onChange={(event) => { setStartDate(event.target.value); setPage(1); }} />
        <Input aria-label={labels("endDate")} type="date" value={endDate} onChange={(event) => { setEndDate(event.target.value); setPage(1); }} />
      </div>
      {(query.isError || hotelsQuery.isError) ? <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">{labels("loadFailed")}</p> : (
        <div className="space-y-3">
          {(query.data?.items ?? []).map((log) => <Card key={log.id}>
            <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex min-w-0 items-start gap-3"><span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-full bg-primary/10 text-primary"><Activity className="size-4" /></span><div className="min-w-0"><CardTitle className="text-base">{log.user?.name ?? log.userName ?? labels("unknownUser")}</CardTitle><p className="mt-1 break-all text-sm text-muted-foreground">{log.action}</p></div></div>
              <div className="flex flex-wrap gap-2 sm:justify-end"><Badge variant="outline">{log.entityType}</Badge><Badge variant="secondary">{new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" }).format(new Date(log.createdAt))}</Badge></div>
            </CardHeader>
            <CardContent className="space-y-2 text-sm text-muted-foreground">
              <div className="flex flex-wrap gap-x-4 gap-y-1">{log.entityId && <span>{labels("entityId")}: {log.entityId}</span>}{log.ipAddress && <span>{labels("ipAddress")}: {log.ipAddress}</span>}</div>
              {log.details !== undefined && log.details !== null && <details className="rounded-lg border px-3 py-2"><summary className="cursor-pointer font-medium text-foreground">{labels("details")}</summary><pre className="mt-2 overflow-auto whitespace-pre-wrap wrap-break-word text-xs">{typeof log.details === "string" ? log.details : JSON.stringify(log.details, null, 2)}</pre></details>}
            </CardContent>
          </Card>)}
          {!query.data?.items.length && <EmptyState icon={hasFilters ? SearchX : Activity} title={hasFilters ? empty("noMatchesTitle") : labels("noActivity")} description={hasFilters ? empty("noMatchesDescription") : labels("noActivityDescription")} action={hasFilters ? { label: empty("clearFilters"), onClick: clearFilters } : undefined} />}
        </div>
      )}
      {query.data && <PaginationControls meta={{ ...query.data.meta, page, limit }} onPageChange={setPage} onLimitChange={(value) => { setLimit(value); setPage(1); }} />}
    </div>
  );
}
