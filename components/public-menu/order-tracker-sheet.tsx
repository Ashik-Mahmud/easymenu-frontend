"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { OrderReceiptModal } from "@/components/shared/order-receipt-modal";
import { OrderReviewCard } from "@/components/public-menu/order-review-card";
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import { formatMenuPrice, isActiveOrderStatus } from "@/lib/public-menu";
import type { PublicOrder, PublicOrderStatus } from "@/types/public-menu.types";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Circle, LoaderCircle } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect } from "react";
import { io } from "socket.io-client";

const orderSteps: PublicOrderStatus[] = ["PENDING", "CONFIRMED", "PREPARING", "SERVED", "COMPLETED"];

interface OrderTrackerSheetProps {
  qrToken: string;
  currency: string;
  orderIds: string[];
  requestedOrderId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelectOrder: (orderId: string) => void;
  onOrderFinished: (orderId: string) => void;
  hotel?: {
    name: string;
    slogan?: string | null;
    address?: string | null;
    phone?: string | null;
    tableName?: string | null;
  };
}

export function OrderTrackerSheet({
  qrToken,
  currency,
  orderIds,
  requestedOrderId,
  open,
  onOpenChange,
  onSelectOrder,
  onOrderFinished,
  hotel,
}: OrderTrackerSheetProps) {
  const t = useTranslations("publicMenu");
  const locale = useLocale();
  const queryClient = useQueryClient();
  const selectedOrderId = requestedOrderId;
  const socketUrl = process.env.NEXT_PUBLIC_SOCKET_URL;

  useEffect(() => {
    if (!selectedOrderId || !open || !socketUrl) return;

    const queryKey = ["public-order", qrToken, selectedOrderId];
    const socket = io(`${socketUrl}/realtime`);
    const joinOrder = () => socket.emit("join:order", { orderId: selectedOrderId });
    const onOrderUpdated = (updatedOrder: PublicOrder | undefined) => {
      if (updatedOrder?.id === selectedOrderId) {
        queryClient.setQueryData(queryKey, updatedOrder);
      } else {
        void queryClient.invalidateQueries({ queryKey });
      }
    };

    socket.on("connect", joinOrder);
    socket.on("order:updated", onOrderUpdated);

    return () => {
      socket.off("connect", joinOrder);
      socket.off("order:updated", onOrderUpdated);
      socket.disconnect();
    };
  }, [open, queryClient, qrToken, selectedOrderId, socketUrl]);

  const orderQuery = useQuery({
    queryKey: ["public-order", qrToken, selectedOrderId],
    queryFn: async () => {
      const response = await api.get<PublicOrder>(
        `/public/orders/${encodeURIComponent(selectedOrderId ?? "")}`,
      );
      return response.data;
    },
    enabled: open && Boolean(selectedOrderId),
    refetchInterval: open ? 15_000 : false,
  });
  const order = orderQuery.data;

  useEffect(() => {
    if (order && !isActiveOrderStatus(order.status)) onOrderFinished(order.id);
  }, [onOrderFinished, order]);

  function getStepIndex(status: PublicOrderStatus) {
    return orderSteps.indexOf(status);
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="mx-auto max-h-[92dvh] w-full max-w-md gap-0 overflow-y-auto rounded-t-2xl p-0">
        <SheetHeader className="border-b px-5 py-4">
          <SheetTitle>{t("trackerTitle")}</SheetTitle>
          <SheetDescription>{t("trackerDescription")}</SheetDescription>
        </SheetHeader>
        <div className="space-y-5 px-5 py-4">
          {orderIds.length > 1 && (
            <div className="flex gap-2 overflow-x-auto pb-1">
              {orderIds.map((id) => (
                <Button
                  key={id}
                  type="button"
                  size="sm"
                  variant={selectedOrderId === id ? "default" : "outline"}
                  onClick={() => onSelectOrder(id)}
                >
                  {t("orderNumberShort", { number: id.slice(-6) })}
                </Button>
              ))}
            </div>
          )}

          {orderQuery.isPending && (
            <div className="space-y-3">
              <Skeleton className="h-5 w-2/3" />
              <Skeleton className="h-20 w-full" />
              <Skeleton className="h-24 w-full" />
            </div>
          )}
          {orderQuery.isError && (
            <p role="alert" className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
              {t("orderLoadError")}
            </p>
          )}
          {order && (
            <>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs text-muted-foreground">{t("invoiceNumber")}</p>
                  <p className="font-semibold">{order.invoiceNumber}</p>
                </div>
                <Badge variant={order.status === "CANCELLED" ? "destructive" : "secondary"}>
                  {t(`status.${order.status}`)}
                </Badge>
              </div>

              {order.status === "CANCELLED" ? (
                <p className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
                  {t("orderCancelled")}
                </p>
              ) : (
                <ol className="grid grid-cols-5 gap-1" aria-label={t("orderProgress")}>
                  {orderSteps?.map((step, index) => {
                    const complete = index <= getStepIndex(order.status);
                    const current = index === getStepIndex(order.status);
                    const Icon = current ? LoaderCircle : complete ? Check : Circle;
                    return (
                      <li key={step} className="min-w-0 text-center">
                        <span
                          className={`mx-auto grid size-8 place-items-center rounded-full ${
                            complete ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
                          }`}
                        >
                          <Icon className={`size-4 ${current ? "animate-spin" : ""}`} />
                        </span>
                        <span className="mt-1 block text-[10px] leading-tight text-muted-foreground">
                          {t(`status.${step}`)}
                        </span>
                      </li>
                    );
                  })}
                </ol>
              )}

              <div className="space-y-3 rounded-xl bg-muted/50 p-4">
                <h3 className="text-sm font-semibold">{t("orderedItems")}</h3>
                {order?.items?.map((item) => (
                  <div key={item.id} className="flex justify-between gap-3 text-sm">
                    <span className="min-w-0 truncate">
                      {item.quantity} × {item.name}
                    </span>
                    <span className="shrink-0 tabular-nums">
                      {formatMenuPrice(item.price * item.quantity, currency, locale)}
                    </span>
                  </div>
                ))}
                <div className="flex justify-between border-t pt-3 font-bold">
                  <span>{t("grandTotal")}</span>
                  <span className="tabular-nums">
                    {formatMenuPrice(order.grandTotal, currency, locale)}
                  </span>
                </div>
              </div>

              {(order.paymentStatus.toUpperCase() === "PAID" ||
                order.status === "SERVED" ||
                order.status === "COMPLETED") && (
                <OrderReceiptModal
                  order={{
                    ...order,
                    orderType: "DINE_IN",
                    tableName: hotel?.tableName,
                  }}
                  hotel={hotel}
                  currency={currency}
                />
              )}

              {(order.status === "SERVED" || order.status === "COMPLETED") && (
                <OrderReviewCard key={order.id} qrToken={qrToken} order={order} />
              )}
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
