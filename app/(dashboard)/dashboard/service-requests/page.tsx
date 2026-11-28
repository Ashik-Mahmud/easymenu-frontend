"use client";

import { LoadingCards } from "@/components/dashboard/loading-cards";
import { EmptyState } from "@/components/shared/empty-state";
import { PaginationControls } from "@/components/shared/pagination-controls";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";
import { useAuthStore } from "@/stores/auth.store";
import { useDebounce } from "@/hooks/use-debounce";
import { normalizePaginatedResponse } from "@/types/pagination.types";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { formatDistanceToNow } from "date-fns";
import { BellOff, BellRing, CheckCircle2, Droplets, ReceiptText, Search, SearchX, Sparkles } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";

type RequestType = "CALL_WAITER" | "REQUEST_BILL" | "NEED_WATER" | "CLEAN_TABLE";
interface ServiceRequest {
  id: string;
  type: RequestType;
  isResolved?: boolean;
  table?: { name?: string } | null;
  tableName?: string | null;
  createdAt: string;
}

export default function ServiceRequestsPage() {
  const t = useTranslations("liveOps");
  const empty = useTranslations("emptyState");
  const queryClient = useQueryClient();
  const isHydrated = useAuthStore((state) => state.isHydrated);
  const accessToken = useAuthStore((state) => state.accessToken);
  const role = useAuthStore((state) => state.user?.role);
  const [view, setView] = useState<"PENDING" | "RESOLVED">("PENDING");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const debouncedSearch = useDebounce(search);
  const query = useQuery({
    queryKey: ["service-requests", page, limit, debouncedSearch, view],
    enabled: isHydrated && Boolean(accessToken),
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const params: Record<string, string | number | boolean> = {
        page,
        limit,
        isResolved: view === "RESOLVED",
      };
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      const response = await api.get<unknown>("/orders/service-requests", { params });
      return normalizePaginatedResponse<ServiceRequest>(response.data, page, limit);
    },
  });
  const resolveMutation = useMutation({
    mutationFn: (id: string) => api.patch(`/orders/service-requests/${id}/resolve`),
    onSuccess: () => {
      toast.success(t("requestResolved"));
      void queryClient.invalidateQueries({ queryKey: ["service-requests"] });
    },
    onError: () => toast.error(t("requestResolveFailed")),
  });

  if (query.isPending) return <div className="space-y-5"><h1 className="text-2xl font-semibold">{t("serviceRequestsTitle")}</h1><LoadingCards count={4} /></div>;
  if (query.isError) return <Alert variant="destructive"><AlertTitle>{t("loadErrorTitle")}</AlertTitle><AlertDescription>{t("loadErrorDescription")}</AlertDescription></Alert>;

  const requests = query.data?.items ?? [];
  const canResolve = role === "OWNER" || role === "MANAGER" || role === "WAITER";
  const hasActiveFilters = Boolean(search.trim()) || view === "RESOLVED";

  const icons: Record<RequestType, typeof BellRing> = {
    CALL_WAITER: BellRing,
    REQUEST_BILL: ReceiptText,
    NEED_WATER: Droplets,
    CLEAN_TABLE: Sparkles,
  };

  return (
    <div className="space-y-5">
      <div><h1 className="text-2xl font-semibold">{t("serviceRequestsTitle")}</h1><p className="mt-1 text-sm text-muted-foreground">{t("serviceRequestsDescription")}</p></div>
      <div className="flex w-fit rounded-lg border p-1">
        <Button type="button" size="sm" variant={view === "PENDING" ? "secondary" : "ghost"} onClick={() => { setView("PENDING"); setPage(1); }}>{t("pending")}</Button>
        <Button type="button" size="sm" variant={view === "RESOLVED" ? "secondary" : "ghost"} onClick={() => { setView("RESOLVED"); setPage(1); }}>{t("resolved")}</Button>
      </div>
      <div className="relative max-w-sm">
        <Search className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input className="pl-8" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder={t("searchRequests")} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {requests.map((request) => {
          const Icon = icons[request.type] ?? BellRing;
          const tableName = request.table?.name ?? request.tableName ?? t("unknownTable");
          return (
            <Card key={request.id}>
              <CardHeader className="flex flex-row items-start justify-between gap-3">
                <div className="flex items-center gap-3"><span className="grid size-10 place-items-center rounded-full bg-primary/10 text-primary"><Icon className="size-5" /></span><div><CardTitle>{tableName}</CardTitle><p className="mt-1 text-xs text-muted-foreground">{formatDistanceToNow(new Date(request.createdAt), { addSuffix: true })}</p></div></div>
                <Badge variant={view === "PENDING" ? "destructive" : "default"}>{t(view === "PENDING" ? "pending" : "resolved")}</Badge>
              </CardHeader>
              <CardContent><p className="font-medium">{t(`requestType.${request.type}`)}</p></CardContent>
              {view === "PENDING" && canResolve && (
                <CardFooter>
                  <Button className="w-full" variant="outline" disabled={resolveMutation.isPending} onClick={() => resolveMutation.mutate(request.id)}>
                    <CheckCircle2 />{t("markResolved")}
                  </Button>
                </CardFooter>
              )}
            </Card>
          );
        })}
      </div>
      {!requests.length && (
        <EmptyState
          icon={hasActiveFilters ? SearchX : BellOff}
          title={hasActiveFilters ? empty("noMatchesTitle") : t("noServiceRequests")}
          description={hasActiveFilters ? empty("noMatchesDescription") : t("noRequestsDescription")}
          action={hasActiveFilters ? {
            label: empty("clearFilters"),
            onClick: () => { setSearch(""); setView("PENDING"); setPage(1); },
          } : undefined}
        />
      )}
      {query.data && (
        <PaginationControls
          meta={{ ...query.data.meta, page, limit }}
          onPageChange={setPage}
          onLimitChange={(nextLimit) => { setLimit(nextLimit); setPage(1); }}
        />
      )}
    </div>
  );
}
