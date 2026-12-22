"use client";

import { LoadingCards } from "@/components/dashboard/loading-cards";
import { useUpgradeModalStore } from "@/components/guards/upgrade-plan-modal";
import { PaginationControls } from "@/components/shared/pagination-controls";
import { BulkQrPrintModal } from "@/components/tables/bulk-qr-print-modal";
import { TableFormDialog } from "@/components/tables/table-form-dialog";
import { TableQrModal } from "@/components/tables/table-qr-modal";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/shared/empty-state";
import { Input } from "@/components/ui/input";
import { useDebounce } from "@/hooks/use-debounce";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth.store";
import { normalizePaginatedResponse } from "@/types/pagination.types";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LayoutGrid, Lock, Pencil, Plus, QrCode, Search, SearchX, Trash2, Unlock, Users } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";
interface TableInfo {
  id: string;
  name: string;
  capacity: number;
  qrToken: string;
  isOpenForOrdering?: boolean;
  isOccupied?: boolean;
  activeOrdersCount?: number;
}

export default function TablesPage() {
  const t = useTranslations("liveOps");
  const empty = useTranslations("emptyState");
  const queryClient = useQueryClient();
  const openUpgrade = useUpgradeModalStore((state) => state.setOpen);
  const isHydrated = useAuthStore((state) => state.isHydrated);
  const accessToken = useAuthStore((state) => state.accessToken);
  const role = useAuthStore((state) => state.user?.role);
  const hotel = useAuthStore((state) => state.hotel);
  const subscription = useAuthStore((state) => state.subscription);
  const [formTable, setFormTable] = useState<TableInfo | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [qrTable, setQrTable] = useState<TableInfo | null>(null);
  const [qrOpen, setQrOpen] = useState(false);
  const [bulkQrOpen, setBulkQrOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const debouncedSearch = useDebounce(search);

  const query = useQuery({
    queryKey: ["tables", page, limit, debouncedSearch],
    enabled: isHydrated && Boolean(accessToken),
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const params: Record<string, string | number> = { page, limit };
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      const response = await api.get<unknown>("/tables", { params });
      return normalizePaginatedResponse<TableInfo>(response.data, page, limit);
    },
  });
  const tableCountQuery = useQuery({
    queryKey: ["tables", "plan-count", 1, 1],
    enabled: isHydrated && Boolean(accessToken),
    queryFn: async () => {
      const response = await api.get<unknown>("/tables", { params: { page: 1, limit: 1 } });
      return normalizePaginatedResponse<TableInfo>(response.data, 1, 1).meta.total;
    },
  });
  const bulkTablesQuery = useQuery({
    queryKey: ["tables", "bulk-qr-print", tableCountQuery.data],
    enabled: bulkQrOpen && Boolean(tableCountQuery.data),
    queryFn: async () => {
      const pageSize = 100;
      const allTables: TableInfo[] = [];
      let pageNumber = 1;
      let total = tableCountQuery.data ?? 0;

      while (allTables.length < total) {
        const response = await api.get<unknown>("/tables", {
          params: { page: pageNumber, limit: pageSize },
        });
        const result = normalizePaginatedResponse<TableInfo>(response.data, pageNumber, pageSize);
        if (result.items.length === 0) break;
        allTables.push(...result.items);
        total = result.meta.total || total;
        pageNumber += 1;
      }

      return allTables;
    },
  });
  const orderingMutation = useMutation({
    mutationFn: ({ id, isOpenForOrdering }: { id: string; isOpenForOrdering: boolean }) =>
      api.patch(`/tables/${id}/ordering-status`, { isOpenForOrdering }),
    onSuccess: () => {
      toast.success(t("orderingStatusUpdated"));
      void queryClient.invalidateQueries({ queryKey: ["tables"] });
    },
    onError: () => toast.error(t("orderingStatusFailed")),
  });
  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/tables/${id}`),
    onSuccess: () => {
      toast.success(t("tableDeleted"));
      void queryClient.invalidateQueries({ queryKey: ["tables"] });
    },
    onError: () => toast.error(t("tableDeleteFailed")),
  });

  if (query.isPending || tableCountQuery.isPending) return <div className="space-y-5"><h1 className="text-2xl font-semibold">{t("tablesTitle")}</h1><LoadingCards count={6} /></div>;
  if (query.isError || tableCountQuery.isError) return <Alert variant="destructive"><AlertTitle>{t("loadErrorTitle")}</AlertTitle><AlertDescription>{t("loadErrorDescription")}</AlertDescription></Alert>;

  const tables = query.data?.items ?? [];
  const tableTotal = tableCountQuery.data ?? 0;
  const maxTables = subscription?.maxTables ?? subscription?.plan?.maxTables ?? 0;
  const atLimit = maxTables > 0 && tableTotal >= maxTables;
  const canManage = role === "OWNER" || role === "MANAGER";
  const canOrdering = canManage || role === "WAITER";

  const addTable = () => {
    if (atLimit) openUpgrade(true, t("tablesLimit"));
    else {
      setFormTable(null);
      setFormOpen(true);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-3">
        <div><h1 className="text-2xl font-semibold">{t("tablesTitle")}</h1><p className="mt-1 text-sm text-muted-foreground">{t("tablesDescription")}</p></div>
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="outline" disabled={!tables.length} onClick={() => setBulkQrOpen(true)}>
            <QrCode />
            {t("printAllQr")}
          </Button>
          {canManage && (
            <Button type="button" onClick={addTable} variant={atLimit ? "outline" : "default"}>
              {atLimit ? <Lock /> : <Plus />}
              {t("addTable")}
            </Button>
          )}
        </div>
      </div>
      {atLimit && <Alert><Lock className="size-4" /><AlertTitle>{t("tablesLimitReached")}</AlertTitle><AlertDescription>{t("tablesLimitDescription", { count: maxTables })}</AlertDescription></Alert>}
      <div className="relative max-w-sm">
        <Search className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input className="pl-8" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder={t("searchTables")} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
     
        {tables.map((table) => {
          const activeOrders = table.activeOrdersCount ?? 0;

          return (
            <div key={table.id} className="group flex flex-col items-center">

              {/* Main Minimalistic Tabletop Card */}
              <Card
                className={cn(
                  "flex w-full flex-1 flex-col justify-between rounded-2xl border bg-card shadow-xs transition-all duration-200 hover:shadow-md",
                  table.isOccupied
                    ? "border-rose-500/30"
                    : "border-border hover:border-primary/40"
                )}
              >
                <CardHeader className="flex flex-row items-start justify-between gap-3 pb-3">
                  <div className="min-w-0">
                    <CardTitle className="truncate text-base font-semibold tracking-tight">
                      {table.name}
                    </CardTitle>
                    <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Users className="h-3.5 w-3.5" />
                      {t("capacityValue", { count: table.capacity })}
                    </p>
                  </div>

                  <span
                    className={cn(
                      "inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium",
                      table.isOccupied
                        ? "bg-rose-500/10 text-rose-600 dark:text-rose-400"
                        : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                    )}
                  >
                    <span
                      className={cn(
                        "h-1.5 w-1.5 rounded-full",
                        table.isOccupied ? "bg-rose-500" : "bg-emerald-500"
                      )}
                    />
                    {table.isOccupied ? t("occupied") : t("available")}
                  </span>
                </CardHeader>

                <CardContent className="space-y-3 pb-4">
                  <div className="flex items-center justify-between rounded-xl bg-muted/40 px-3 py-2 text-xs">
                    <span className="text-muted-foreground">
                      {t("activeOrdersCount", { count: activeOrders })}
                    </span>
                    <span
                      className={cn(
                        "font-semibold",
                        activeOrders > 0 ? "text-foreground" : "text-muted-foreground"
                      )}
                    >
                      {activeOrders}
                    </span>
                  </div>

                  {canOrdering && (
                    <Button
                      type="button"
                      size="sm"
                      variant={table.isOpenForOrdering ? "default" : "outline"}
                      className="h-9 w-full gap-2 rounded-xl text-xs font-medium"
                      disabled={orderingMutation.isPending}
                      onClick={() =>
                        orderingMutation.mutate({
                          id: table.id,
                          isOpenForOrdering: !table.isOpenForOrdering,
                        })
                      }
                    >
                      {table.isOpenForOrdering ? (
                        <Unlock className="h-3.5 w-3.5" />
                      ) : (
                        <Lock className="h-3.5 w-3.5" />
                      )}
                      {table.isOpenForOrdering
                        ? t("openForOrdering")
                        : t("orderingLocked")}
                    </Button>
                  )}
                </CardContent>

                <CardFooter className="flex items-center justify-between gap-2 border-t px-4 py-2.5">
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="h-8 gap-1.5 px-2.5 text-xs font-medium"
                    onClick={() => {
                      setQrTable(table);
                      setQrOpen(true);
                    }}
                  >
                    <QrCode className="h-3.5 w-3.5" />
                    {t("qrCode")}
                  </Button>

                  {canManage && (
                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8 text-muted-foreground hover:text-foreground"
                        title={t("edit")}
                        aria-label={t("edit")}
                        onClick={() => {
                          setFormTable(table);
                          setFormOpen(true);
                        }}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                        title={t("delete")}
                        aria-label={t("delete")}
                        disabled={deleteMutation.isPending}
                        onClick={() => {
                          if (
                            window.confirm(
                              t("deleteTableConfirm", { name: table.name })
                            )
                          ) {
                            deleteMutation.mutate(table.id);
                          }
                        }}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  )}
                </CardFooter>
              </Card>

            </div>
          );
        })}

      </div>
      {!tables.length && (
        <EmptyState
          icon={search.trim() ? SearchX : LayoutGrid}
          title={search.trim() ? empty("noMatchesTitle") : t("noTables")}
          description={search.trim() ? empty("noMatchesDescription") : t("noTablesDescription")}
          action={search.trim()
            ? { label: empty("clearFilters"), onClick: () => { setSearch(""); setPage(1); } }
            : canManage && !atLimit
              ? { label: t("addTable"), onClick: addTable, icon: Plus }
              : undefined}
        />
      )}
      {query?.data?.meta?.total && (
        <PaginationControls
          meta={{ ...query.data.meta, page, limit }}
          onPageChange={setPage}
          onLimitChange={(nextLimit) => { setLimit(nextLimit); setPage(1); }}
        />
      )}
      <TableFormDialog key={formTable?.id ?? "new"} table={formTable} open={formOpen} onOpenChange={setFormOpen} />
      {qrOpen && (
        <TableQrModal
          hotelName={hotel?.name ?? ""}
          table={qrTable}
          open={qrOpen}
          onOpenChange={setQrOpen}
          canRegenerate={canManage}
        />
      )}
      {bulkQrOpen && (
        <BulkQrPrintModal
          hotelName={hotel?.name ?? ""}
          tables={bulkTablesQuery.data ?? []}
          open={bulkQrOpen}
          onOpenChange={setBulkQrOpen}
          isLoading={bulkTablesQuery.isPending}
          isError={bulkTablesQuery.isError}
        />
      )}
    </div>
  );
}
