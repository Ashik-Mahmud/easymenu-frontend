"use client";

import { LoadingCards } from "@/components/dashboard/loading-cards";
import { AddItemsDialog } from "@/components/orders/add-items-dialog";
import { PaymentModal } from "@/components/orders/payment-modal";
import { EmptyState } from "@/components/shared/empty-state";
import { OrderReceiptModal } from "@/components/shared/order-receipt-modal";
import { PaginationControls } from "@/components/shared/pagination-controls";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { useDebounce } from "@/hooks/use-debounce";
import { api } from "@/lib/api";
import { useAuthStore } from "@/stores/auth.store";
import { normalizePaginatedResponse } from "@/types/pagination.types";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { formatDistanceToNow } from "date-fns";
import { MoreHorizontal, Plus, ReceiptText, Search, SearchX } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";

type OrderStatus = "PENDING" | "CONFIRMED" | "PREPARING" | "SERVED" | "COMPLETED" | "CANCELLED";
interface OrderItem {
  id?: string;
  name?: string;
  quantity: number;
  price?: number;
  unitPrice?: number;
  menuItem?: { name?: string } | null;
}
interface Order {
  id: string;
  invoiceNumber: string;
  orderType: "DINE_IN" | "TAKEAWAY";
  status: OrderStatus;
  paymentStatus: "UNPAID" | "PAID";
  paymentMethod?: string | null;
  table?: { name?: string } | null;
  tableName?: string | null;
  customerName?: string | null;
  customerPhone?: string | null;
  customerNote?: string | null;
  items: OrderItem[];
  subTotal: number;
  vatAmount?: number;
  discount?: number;
  grandTotal: number;
  createdAt: string;
}

const activeStatuses: OrderStatus[] = ["PENDING", "CONFIRMED", "PREPARING", "SERVED"];

export default function OrdersPage() {
  const t = useTranslations("liveOps");
  const empty = useTranslations("emptyState");
  const locale = useLocale();
  const queryClient = useQueryClient();
  const isHydrated = useAuthStore((state) => state.isHydrated);
  const accessToken = useAuthStore((state) => state.accessToken);
  const role = useAuthStore((state) => state.user?.role);
  const hotel = useAuthStore((state) => state.hotel);
  const [status, setStatus] = useState<"ALL_ACTIVE" | OrderStatus>("ALL_ACTIVE");
  const [payment, setPayment] = useState<"ALL" | "UNPAID" | "PAID">("ALL");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const debouncedSearch = useDebounce(search);
  const [selectedAddOrder, setSelectedAddOrder] = useState<string | null>(null);
  const [selectedPaymentOrder, setSelectedPaymentOrder] = useState<Order | null>(null);

  const ordersQuery = useQuery({
    queryKey: ["orders", page, limit, debouncedSearch, status, payment],
    enabled: isHydrated && Boolean(accessToken),
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const params: Record<string, string | number> = { page, limit };
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      if (status !== "ALL_ACTIVE") params.status = status;
      if (payment !== "ALL") params.paymentStatus = payment;
      const response = await api.get<unknown>("/orders", { params });
      return normalizePaginatedResponse<Order>(response.data, page, limit);
    },
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, nextStatus }: { id: string; nextStatus: OrderStatus }) =>
      api.patch(`/orders/${id}/status`, { status: nextStatus }),
    onSuccess: () => {
      toast.success(t("statusUpdated"));
      void queryClient.invalidateQueries({ queryKey: ["orders"] });
      void queryClient.invalidateQueries({ queryKey: ["tables"] });
    },
    onError: () => toast.error(t("statusUpdateFailed")),
  });

  const money = new Intl.NumberFormat(locale === "bn" ? "bn-BD" : "en-BD", {
    style: "currency",
    currency: "BDT",
    maximumFractionDigits: 2,
  });
  const orders = ordersQuery.data?.items ?? [];
  const visibleOrders = status === "ALL_ACTIVE"
    ? orders.filter((order) => activeStatuses.includes(order.status))
    : orders;

  if (ordersQuery.isPending) {
    return <div className="space-y-5"><h1 className="text-2xl font-semibold">{t("liveOrdersTitle")}</h1><LoadingCards count={6} /></div>;
  }
  if (ordersQuery.isError) {
    return <Alert variant="destructive"><AlertTitle>{t("loadErrorTitle")}</AlertTitle><AlertDescription>{t("loadErrorDescription")}</AlertDescription></Alert>;
  }

  const tabs: Array<"ALL_ACTIVE" | OrderStatus> = ["ALL_ACTIVE", "PENDING", "CONFIRMED", "PREPARING", "SERVED", "COMPLETED", "CANCELLED"];
  const canAddItems = role === "OWNER" || role === "MANAGER" || role === "WAITER";
  const canSettle = role === "OWNER" || role === "MANAGER";
  const hasActiveFilters = status !== "ALL_ACTIVE" || payment !== "ALL" || Boolean(search.trim());

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold">{t("liveOrdersTitle")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("liveOrdersDescription")}</p>
      </div>
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex max-w-full gap-1 overflow-x-auto rounded-lg border p-1">
          {tabs.map((tab) => (
            <Button key={tab} type="button" size="sm" variant={status === tab ? "destructive" : "ghost"} onClick={() => { setStatus(tab); setPage(1); }}>
              {t(`statusTab.${tab}`)}
            </Button>
          ))}
        </div>
        <div className="flex gap-2">
          <div className="relative min-w-0 flex-1 lg:w-64 lg:flex-none">
            <Search className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input className="pl-8" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder={t("searchOrders")} />
          </div>
          <select aria-label={t("paymentStatus")} className="h-8 rounded-lg border border-input bg-background px-2 text-sm" value={payment} onChange={(event) => { setPayment(event.target.value as "ALL" | "UNPAID" | "PAID"); setPage(1); }}>
            <option value="ALL">{t("paymentAll")}</option>
            <option value="UNPAID">{t("UNPAID")}</option>
            <option value="PAID">{t("PAID")}</option>
          </select>
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {visibleOrders.map((order) => {
          const tableName = order.table?.name ?? order.tableName;
          const nextStatus: Partial<Record<OrderStatus, OrderStatus>> = {
            PENDING: "CONFIRMED",
            CONFIRMED: "PREPARING",
            PREPARING: "SERVED",
          };
          const nextStatusLabel: Partial<Record<OrderStatus, string>> = {
            PENDING: t("confirm"),
            CONFIRMED: t("startPreparing"),
            PREPARING: t("markServed"),
          };
          const statusVariant =
            order.status === "CANCELLED" ? "destructive" :
            order.status === "PENDING" ? "secondary" :
            ["SERVED", "COMPLETED"].includes(order.status) ? "default" : "outline";
          const canAddItemsToOrder =
            canAddItems &&
            !(["COMPLETED", "CANCELLED"] as OrderStatus[]).includes(order.status) &&
            order.paymentStatus !== "PAID";
          const canCancelOrder = order.status === "PENDING";

          return (
            <Card key={order.id} className="min-w-0">
              <CardHeader className="flex flex-row items-start justify-between gap-3">
                <div>
                  <CardTitle>#{order.invoiceNumber}</CardTitle>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {order.orderType === "DINE_IN" ? tableName ?? t("dineIn") : t("takeaway")}
                    {" · "}
                    {formatDistanceToNow(new Date(order.createdAt), { addSuffix: true })}
                  </p>
                </div>
                <div className="flex flex-wrap justify-end gap-1">
                  <Badge variant="outline">{t(order.orderType)}</Badge>
                  <Badge variant={statusVariant}>{t(order.status)}</Badge>
                  <Badge variant={order.paymentStatus === "PAID" ? "default" : "destructive"}>{t(order.paymentStatus)}</Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                {(order.customerName || order.customerPhone || order.customerNote) && (
                  <div className="rounded-lg bg-muted/50 p-2.5 text-xs">
                    {order.customerName && <p className="font-medium">{order.customerName}</p>}
                    {order.customerPhone && <p className="text-muted-foreground">{order.customerPhone}</p>}
                    {order.customerNote && <p className="mt-1">{order.customerNote}</p>}
                  </div>
                )}
                <div className="space-y-2">
                  {order?.items?.map((item, index) => (
                    <div key={item.id ?? `${item.menuItem?.name ?? item.name}-${index}`} className="flex justify-between gap-3 text-sm">
                      <span className="min-w-0 truncate">{item.quantity}× {item.menuItem?.name ?? item.name}</span>
                      <span className="shrink-0 text-muted-foreground font-mono">{money.format((item.unitPrice ?? item.price ?? 0) * item.quantity)}</span>
                    </div>
                  ))}
                </div>
                <div className="flex justify-between border-t pt-3 font-semibold"><span>{t("grandTotal")}</span><span className="font-mono">{money.format(order?.grandTotal)}</span></div>
              </CardContent>
              <CardFooter className="flex items-center justify-between gap-2 border-t pt-4">
                <div className="flex min-w-0 flex-wrap gap-2">
                  {nextStatus[order.status] && (
                    <Button size="sm" onClick={() => statusMutation.mutate({ id: order.id, nextStatus: nextStatus[order.status]! })} disabled={statusMutation.isPending}>
                      {nextStatusLabel[order.status]}
                    </Button>
                  )}
                  {canSettle && order.paymentStatus === "UNPAID" && order.status !== "CANCELLED" && (
                    <Button size="sm" variant="outline" onClick={() => setSelectedPaymentOrder(order)}>
                      <ReceiptText />
                      {t("settlePay")}
                    </Button>
                  )}
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <OrderReceiptModal order={order} hotel={hotel} iconOnly />
                  {(canAddItemsToOrder || canCancelOrder) && (
                    <DropdownMenu>
                      <DropdownMenuTrigger
                        render={
                          <Button type="button" size="icon-sm" variant="ghost" aria-label={t("orderActions")}>
                            <MoreHorizontal />
                          </Button>
                        }
                      />
                      <DropdownMenuContent align="end">
                        {canAddItemsToOrder && (
                          <DropdownMenuItem onClick={() => setSelectedAddOrder(order.id)}>
                            <Plus />
                            {t("addItems")}
                          </DropdownMenuItem>
                        )}
                        {canCancelOrder && (
                          <DropdownMenuItem
                            variant="destructive"
                            onClick={() => statusMutation.mutate({ id: order.id, nextStatus: "CANCELLED" })}
                            disabled={statusMutation.isPending}
                          >
                            {t("cancel")}
                          </DropdownMenuItem>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  )}
                </div>
              </CardFooter>
            </Card>
          );
        })}
      </div>
      {!visibleOrders.length && (
        <EmptyState
          icon={hasActiveFilters ? SearchX : ReceiptText}
          title={hasActiveFilters ? empty("noMatchesTitle") : t("noOrders")}
          description={hasActiveFilters ? empty("noMatchesDescription") : t("noOrdersDescription")}
          action={hasActiveFilters ? {
            label: empty("clearFilters"),
            onClick: () => { setStatus("ALL_ACTIVE"); setPayment("ALL"); setSearch(""); setPage(1); },
          } : undefined}
        />
      )}
      {ordersQuery.data && (
        <PaginationControls
          meta={{ ...ordersQuery.data.meta, page, limit }}
          onPageChange={setPage}
          onLimitChange={(nextLimit) => { setLimit(nextLimit); setPage(1); }}
        />
      )}
      <AddItemsDialog orderId={selectedAddOrder} open={Boolean(selectedAddOrder)} onOpenChange={(open) => !open && setSelectedAddOrder(null)} />
      <PaymentModal key={selectedPaymentOrder?.id ?? "none"} order={selectedPaymentOrder} open={Boolean(selectedPaymentOrder)} onOpenChange={(open) => !open && setSelectedPaymentOrder(null)} />
    </div>
  );
}
