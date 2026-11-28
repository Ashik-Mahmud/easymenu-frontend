"use client";

import { LoadingCards } from "@/components/dashboard/loading-cards";
import { useUpgradeModalStore } from "@/components/guards/upgrade-plan-modal";
import { PaginationControls } from "@/components/shared/pagination-controls";
import { TableFormDialog } from "@/components/tables/table-form-dialog";
import { TableQrModal } from "@/components/tables/table-qr-modal";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useDebounce } from "@/hooks/use-debounce";
import { api } from "@/lib/api";
import { useAuthStore } from "@/stores/auth.store";
import { normalizePaginatedResponse } from "@/types/pagination.types";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Lock, Plus, QrCode, Search, Unlock } from "lucide-react";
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
        {canManage && (
          <Button type="button" onClick={addTable} variant={atLimit ? "outline" : "default"}>
            {atLimit ? <Lock /> : <Plus />}
            {t("addTable")}
          </Button>
        )}
      </div>
      {atLimit && <Alert><Lock className="size-4" /><AlertTitle>{t("tablesLimitReached")}</AlertTitle><AlertDescription>{t("tablesLimitDescription", { count: maxTables })}</AlertDescription></Alert>}
      <div className="relative max-w-sm">
        <Search className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input className="pl-8" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder={t("searchTables")} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {tables.map((table) => (
          <Card key={table.id}>
            <CardHeader className="flex flex-row items-start justify-between gap-3">
              <div><CardTitle>{table.name}</CardTitle><p className="mt-1 text-xs text-muted-foreground">{t("capacityValue", { count: table.capacity })}</p></div>
              <Badge variant={table.isOccupied ? "destructive" : "default"}>{table.isOccupied ? t("occupied") : t("available")}</Badge>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm text-muted-foreground">{t("activeOrdersCount", { count: table.activeOrdersCount ?? 0 })}</p>
              {canOrdering && (
                <Button
                  type="button"
                  className="w-full"
                  variant={table.isOpenForOrdering ? "default" : "outline"}
                  disabled={orderingMutation.isPending}
                  onClick={() => orderingMutation.mutate({ id: table.id, isOpenForOrdering: !table.isOpenForOrdering })}
                >
                  {table.isOpenForOrdering ? <Unlock /> : <Lock />}
                  {table.isOpenForOrdering ? t("openForOrdering") : t("orderingLocked")}
                </Button>
              )}
            </CardContent>
            <CardFooter className="flex flex-wrap gap-2">
              <Button type="button" size="sm" variant="outline" onClick={() => { setQrTable(table); setQrOpen(true); }}><QrCode />{t("qrCode")}</Button>
              {canManage && (
                <>
                  <Button type="button" size="sm" variant="outline" onClick={() => { setFormTable(table); setFormOpen(true); }}>{t("edit")}</Button>
                  <Button type="button" size="sm" variant="destructive" disabled={deleteMutation.isPending} onClick={() => {
                    if (window.confirm(t("deleteTableConfirm", { name: table.name }))) deleteMutation.mutate(table.id);
                  }}>{t("delete")}</Button>
                </>
              )}
            </CardFooter>
          </Card>
        ))}
      </div>
      {!tables.length && <p className="py-12 text-center text-sm text-muted-foreground">{t("noTables")}</p>}
      {query?.data?.meta?.total  && (
        <PaginationControls
          meta={{ ...query.data.meta, page, limit }}
          onPageChange={setPage}
          onLimitChange={(nextLimit) => { setLimit(nextLimit); setPage(1); }}
        />
      )}
      <TableFormDialog key={formTable?.id ?? "new"} table={formTable} open={formOpen} onOpenChange={setFormOpen} />
      <TableQrModal hotelName={hotel?.name ?? ""} table={qrTable} open={qrOpen} onOpenChange={setQrOpen} canRegenerate={canManage} />
    </div>
  );
}
