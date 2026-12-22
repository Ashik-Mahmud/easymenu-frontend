"use client";

import { OrderReceiptModal } from "@/components/shared/order-receipt-modal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { api } from "@/lib/api";
import { useAuthStore } from "@/stores/auth.store";
import { normalizePaginatedResponse } from "@/types/pagination.types";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { formatDistanceToNow } from "date-fns";
import { bn, enUS } from "date-fns/locale";
import {
    BellRing,
    CheckCircle2,
    ChevronRight,
    Circle,
    Clock3,
    Droplets,
    Eye,
    ReceiptText,
    Sparkles,
    X,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

type OrderStatus = "PENDING" | "CONFIRMED" | "PREPARING" | "SERVED" | "COMPLETED" | "CANCELLED";
type RequestType = "CALL_WAITER" | "REQUEST_BILL" | "NEED_WATER" | "CLEAN_TABLE" | "NEED_TISSUE";

interface OrderItem {
  id?: string;
  quantity: number;
  name?: string;
  price?: number;
  unitPrice?: number;
  menuItem?: { name?: string } | null;
}

interface LiveOrder {
  id: string;
  invoiceNumber: string;
  orderType: "DINE_IN" | "TAKEAWAY";
  status: OrderStatus;
  paymentStatus?: string;
  paymentMethod?: string | null;
  table?: { name?: string } | null;
  tableName?: string | null;
  customerName?: string | null;
  customerNote?: string | null;
  subTotal?: number;
  vatAmount?: number;
  discount?: number;
  items?: OrderItem[];
  grandTotal: number;
  createdAt: string;
}

interface ServiceRequest {
  id: string;
  type: RequestType;
  table?: { name?: string } | null;
  tableName?: string | null;
  createdAt: string;
  isResolved: boolean;
}

const activeOrderStatuses: OrderStatus[] = ["PENDING", "CONFIRMED", "PREPARING"];

function elapsed(date: string, locale: string) {
  return formatDistanceToNow(new Date(date), { addSuffix: true, locale: locale === "bn" ? bn : enUS });
}

export function LiveQuickView() {
  const t = useTranslations("liveOps");
  const locale = useLocale();
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const { isHydrated, accessToken, user } = useAuthStore();
  const hotel = useAuthStore((state) => state.hotel);
  const role = user?.role;
  const canSeeRequests = role === "OWNER" || role === "MANAGER" || role === "WAITER";
  const canSeeOrders = canSeeRequests || role === "CHEF";
  const isOnLivePage = pathname === "/dashboard/orders" || pathname === "/dashboard/service-requests";
  const enabled = isHydrated && Boolean(accessToken) && canSeeOrders && !isOnLivePage;
  const [open, setOpen] = useState(false);
  const [detailOrderId, setDetailOrderId] = useState<string | null>(null);

  const ordersQuery = useQuery({
    queryKey: ["orders", "quick-view"],
    enabled,
    staleTime: 15_000,
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const responses = await Promise.all(activeOrderStatuses.map((status) =>
        api.get<unknown>("/orders", { params: { page: 1, limit: 4, status } }),
      ));
      const paginated = responses.map((response) =>
        normalizePaginatedResponse<LiveOrder>(response.data, 1, 4),
      );
      const items = new Map<string, LiveOrder>();
      for (const result of paginated) {
        for (const order of result.items) {
          if (activeOrderStatuses.includes(order.status)) items.set(order.id, order);
        }
      }
      return {
        items: [...items.values()].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, 4),
        total: paginated.reduce((count, result) => count + result.meta.total, 0),
      };
    },
  });
  const requestsQuery = useQuery({
    queryKey: ["service-requests", "quick-view"],
    enabled: enabled && canSeeRequests,
    staleTime: 15_000,
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const response = await api.get<unknown>("/orders/service-requests", {
        params: { page: 1, limit: 4, isResolved: false },
      });
      return normalizePaginatedResponse<ServiceRequest>(response.data, 1, 4);
    },
  });
  const detailQuery = useQuery({
    queryKey: ["orders", "quick-view-detail", detailOrderId],
    enabled: Boolean(detailOrderId) && isHydrated && Boolean(accessToken),
    queryFn: async () => (await api.get<LiveOrder>(`/orders/${detailOrderId}`)).data,
  });
  const confirmOrder = useMutation({
    mutationFn: (id: string) => api.patch(`/orders/${id}/status`, { status: "CONFIRMED" }),
    onSuccess: () => {
      toast.success(t("statusUpdated"));
      void queryClient.invalidateQueries({ queryKey: ["orders", "quick-view"] });
      void queryClient.invalidateQueries({ queryKey: ["orders"] });
    },
    onError: () => toast.error(t("statusUpdateFailed")),
  });
  const resolveRequest = useMutation({
    mutationFn: (id: string) => api.patch(`/orders/service-requests/${id}/resolve`),
    onSuccess: () => {
      toast.success(t("requestResolved"));
      void queryClient.invalidateQueries({ queryKey: ["service-requests", "quick-view"] });
      void queryClient.invalidateQueries({ queryKey: ["service-requests"] });
    },
    onError: () => toast.error(t("requestResolveFailed")),
  });

  if (!enabled) return null;

  const orders = ordersQuery.data?.items ?? [];
  const requests = canSeeRequests ? requestsQuery.data?.items ?? [] : [];
  const orderCount = ordersQuery.data?.total ?? 0;
  const requestCount = canSeeRequests ? requestsQuery.data?.meta.total ?? 0 : 0;
  const totalCount = orderCount + requestCount;
  const hasError = ordersQuery.isError || (canSeeRequests && requestsQuery.isError);
  if (totalCount === 0 && !hasError) return null;

  const money = new Intl.NumberFormat(locale === "bn" ? "bn-BD" : "en-BD", {
    style: "currency",
    currency: "BDT",
    maximumFractionDigits: 0,
  });
  const number = new Intl.NumberFormat(locale === "bn" ? "bn-BD" : "en-BD");
  const requestIcons: Record<RequestType, typeof BellRing> = {
    CALL_WAITER: BellRing,
    REQUEST_BILL: ReceiptText,
    NEED_WATER: Droplets,
    CLEAN_TABLE: Sparkles,
    NEED_TISSUE: Sparkles,
  };
  const summary = [
    orderCount > 0 ? t("pendingOrdersCount", { count: orderCount }) : "",
    requestCount > 0 ? t("requestsCount", { count: requestCount }) : "",
  ].filter(Boolean).join(" · ");

  return (
    <>
      {open && (
        <section
          aria-label={t("liveActivity")}
          className="fixed inset-x-2 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-40 flex max-h-[72dvh] flex-col overflow-hidden rounded-2xl border bg-card/95 shadow-2xl backdrop-blur-md md:inset-x-auto md:bottom-20 md:right-6 md:w-104"
        >
          <header className="flex items-center justify-between gap-3 border-b px-4 py-3">
            <div className="flex min-w-0 items-center gap-2">
              <h2 className="truncate font-semibold">{t("liveActivity")}</h2>
              <Badge variant="secondary">{number.format(totalCount)}</Badge>
            </div>
            <Button type="button" size="icon-sm" variant="ghost" aria-label={t("closeQuickView")} onClick={() => setOpen(false)}>
              <X />
            </Button>
          </header>
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-3">
            {ordersQuery.isError && <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-xs text-destructive">{t("loadErrorDescription")}</p>}
            {canSeeRequests && requestsQuery.isError && <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-xs text-destructive">{t("loadErrorDescription")}</p>}
            {orders.length > 0 && (
              <section className="space-y-2" aria-label={t("pendingOrdersCount", { count: orderCount })}>
                <h3 className="px-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{t("pendingOrdersCount", { count: orderCount })}</h3>
                <ul className="space-y-2">
                  {orders.map((order) => {
                    const tableName = order.orderType === "TAKEAWAY"
                      ? t("takeaway")
                      : order.table?.name ?? order.tableName ?? t("unknownTable");
                    return (
                      <li key={order.id} className="rounded-xl border bg-background/70 p-3">
                        <div className="flex items-start justify-between gap-2">
                          <button type="button" className="min-w-0 flex-1 text-left" onClick={() => setDetailOrderId(order.id)}>
                            <span className="block truncate text-sm font-medium">{tableName}</span>
                            <span className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
                              <span>#{order.invoiceNumber}</span><span className="inline-flex items-center gap-1"><Clock3 className="size-3" />{elapsed(order.createdAt, locale)}</span>
                            </span>
                          </button>
                          <Badge variant={order.status === "PENDING" ? "secondary" : "outline"}>{t(order.status)}</Badge>
                        </div>
                        <div className="mt-2 flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold">{money.format(order.grandTotal)}</span>
                          <div className="flex gap-1">
                            <Button type="button" size="sm" variant="ghost" onClick={() => setDetailOrderId(order.id)}><Eye />{t("viewDetails")}</Button>
                            {order.status === "PENDING" && <Button type="button" size="sm" onClick={() => confirmOrder.mutate(order.id)} disabled={confirmOrder.isPending}>{t("quickConfirm")}</Button>}
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}
            {canSeeRequests && requests.length > 0 && (
              <section className="space-y-2" aria-label={t("requestsCount", { count: requestCount })}>
                <h3 className="px-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{t("requestsCount", { count: requestCount })}</h3>
                <ul className="space-y-2">
                  {requests.map((request) => {
                    const Icon = requestIcons[request.type] ?? BellRing;
                    return (
                      <li key={request.id} className="flex items-center gap-2 rounded-xl border bg-background/70 p-3">
                        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary/10 text-primary"><Icon className="size-4" /></span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium">{request.table?.name ?? request.tableName ?? t("unknownTable")}</p>
                          <p className="mt-0.5 flex flex-wrap items-center gap-1 text-xs text-muted-foreground"><span>{t(`requestType.${request.type}`)}</span><span>·</span><span>{elapsed(request.createdAt, locale)}</span></p>
                        </div>
                        <Button type="button" size="sm" variant="outline" onClick={() => resolveRequest.mutate(request.id)} disabled={resolveRequest.isPending}><CheckCircle2 />{t("quickResolve")}</Button>
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}
            {totalCount === 0 && hasError && <p className="px-2 py-4 text-sm text-muted-foreground">{t("loadErrorDescription")}</p>}
          </div>
          <footer className="flex flex-wrap justify-between gap-2 border-t bg-muted/30 p-3">
            <Link href="/dashboard/orders" className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground">{t("viewAllOrders")}<ChevronRight className="size-4" /></Link>
            {canSeeRequests && <Link href="/dashboard/service-requests" className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground">{t("viewAllRequests")}<ChevronRight className="size-4" /></Link>}
          </footer>
        </section>
      )}
      <Button
        type="button"
        variant="outline"
        className="fixed bottom-20 right-4 z-40 h-auto max-w-[calc(100vw-2rem)] gap-2 rounded-full border bg-card/95 px-4 py-2.5 shadow-lg backdrop-blur-md md:bottom-6 md:right-6"
        aria-expanded={open}
        aria-label={`${t("liveActivity")}${summary ? `: ${summary}` : ""}`}
        onClick={() => setOpen((value) => !value)}
      >
        <span className="relative flex size-2.5 shrink-0">
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-rose-500 opacity-60" />
          <Circle className="relative size-2.5 fill-rose-500 text-rose-500" />
        </span>
        <span className="truncate text-xs font-semibold">{hasError && !summary ? t("liveActivity") : summary}</span>
      </Button>
      <Dialog open={Boolean(detailOrderId)} onOpenChange={(nextOpen) => { if (!nextOpen) setDetailOrderId(null); }}>
        <DialogContent showCloseButton={false} className="max-h-[85dvh] overflow-y-auto sm:max-w-md">
          <DialogHeader className="pr-8">
            <DialogTitle>{t("quickOrderDetails")}</DialogTitle>
            {detailQuery.data && <DialogDescription>#{detailQuery.data.invoiceNumber} · {detailQuery.data.table?.name ?? detailQuery.data.tableName ?? t("takeaway")}</DialogDescription>}
            <Button type="button" size="icon-sm" variant="ghost" className="absolute right-2 top-2" aria-label={t("closeQuickView")} onClick={() => setDetailOrderId(null)}><X /></Button>
          </DialogHeader>
          {detailQuery.isPending && <p className="py-4 text-sm text-muted-foreground">{t("quickLoading")}</p>}
          {detailQuery.isError && <p role="alert" className="py-4 text-sm text-destructive">{t("quickOrderLoadFailed")}</p>}
          {detailQuery.data && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3"><Badge variant={detailQuery.data.status === "PENDING" ? "secondary" : "outline"}>{t(detailQuery.data.status)}</Badge><span className="text-sm text-muted-foreground">{elapsed(detailQuery.data.createdAt, locale)}</span></div>
              <ul className="space-y-2">
                {(detailQuery.data.items ?? []).map((item, index) => <li key={item.id ?? `${item.name ?? item.menuItem?.name}-${index}`} className="flex justify-between gap-3 text-sm"><span>{item.quantity}× {item.menuItem?.name ?? item.name}</span><span className="shrink-0 text-muted-foreground">{money.format((item.unitPrice ?? item.price ?? 0) * item.quantity)}</span></li>)}
                {!detailQuery.data.items?.length && <li className="text-sm text-muted-foreground">{t("noOrderItems")}</li>}
              </ul>
              {detailQuery.data.customerNote && <div className="rounded-lg bg-muted p-3"><p className="text-xs font-medium text-muted-foreground">{t("customerNote")}</p><p className="mt-1 text-sm">{detailQuery.data.customerNote}</p></div>}
              <div className="flex items-center justify-between border-t pt-3 font-semibold"><span>{t("grandTotal")}</span><span>{money.format(detailQuery.data.grandTotal)}</span></div>
              <OrderReceiptModal
                order={{ ...detailQuery.data, items: detailQuery.data.items ?? [] }}
                hotel={hotel}
              />
              <Link href="/dashboard/orders" className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">{t("viewAllOrders")}<ChevronRight className="size-4" /></Link>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
