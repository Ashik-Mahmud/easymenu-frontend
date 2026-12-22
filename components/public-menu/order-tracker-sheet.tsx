"use client";

import { OrderReviewCard } from "@/components/public-menu/order-review-card";
import { OrderReceiptModal } from "@/components/shared/order-receipt-modal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import { formatMenuPrice } from "@/lib/public-menu";
import type { PublicOrder, PublicOrderStatus } from "@/types/public-menu.types";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Circle, Clock, LoaderCircle } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect } from "react";
import { io } from "socket.io-client";

const orderSteps: PublicOrderStatus[] = ["PENDING", "CONFIRMED", "PREPARING", "SERVED", "COMPLETED"];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function toFiniteNumber(value: unknown) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

function isFinishedOrder(order: Pick<PublicOrder, "status" | "paymentStatus">) {
  return order.status === "COMPLETED" ||
    order.status === "CANCELLED" ||
    String(order.paymentStatus ?? "").toUpperCase() === "PAID";
}

export function getEstimatedPrepMinutes(order: PublicOrder) {
  const estimate = Number(order.estimatedPrepMinutes);
  if (Number.isFinite(estimate) && estimate > 0) return estimate;

  const items = Array.isArray(order.items) ? order.items : [];
  const itemEstimates = items
    .map((item) => isRecord(item) && isRecord(item.menuItem)
      ? Number(item.menuItem.preparationTime)
      : Number.NaN)
    .filter((minutes) => Number.isFinite(minutes) && minutes > 0);
  return itemEstimates.length ? Math.max(...itemEstimates) : null;
}

function mergeOrderUpdate(previous: PublicOrder, payload: Partial<PublicOrder>): PublicOrder {
  const merged = { ...previous, ...payload };
  const numericFields = ["subTotal", "vatAmount", "discount", "grandTotal"] as const;

  for (const field of numericFields) {
    if (!Number.isFinite(Number(payload[field]))) merged[field] = previous[field];
  }

  const incomingItems = payload.items;
  const hasIncompleteItemNames = Array.isArray(incomingItems) && incomingItems.some(
    (item) => !isRecord(item) ||
      !isRecord(item.menuItem) ||
      typeof item.menuItem.name !== "string" ||
      !item.menuItem.name.trim(),
  );
  if (
    !Array.isArray(incomingItems) ||
    incomingItems.length === 0 ||
    hasIncompleteItemNames
  ) {
    merged.items = previous.items;
  }

  return merged;
}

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
    if (orderIds.length === 0 || !socketUrl) return;

    const socket = io(`${socketUrl}/realtime`);
    const joinOrders = () => {
      for (const orderId of orderIds) socket.emit("join:order", { orderId });
    };
    const onOrderUpdated = (incoming: unknown) => {
      if (!isRecord(incoming)) return;
      const payload = incoming.data ?? incoming;
      const orderId = incoming.id;
      if (typeof orderId !== "string" || !orderIds.includes(orderId)) return;

      const queryKey = ["public-order", qrToken, orderId];
      let updatedOrder: PublicOrder | undefined;
      if (isRecord(payload)) {
        updatedOrder = queryClient.setQueryData<PublicOrder>(queryKey, (previous) => {
          if (!previous) return previous;
          return mergeOrderUpdate(previous, payload as Partial<PublicOrder>);
        });
      }

      void queryClient.invalidateQueries({ queryKey });
      if (updatedOrder && isFinishedOrder(updatedOrder)) onOrderFinished(orderId);
      else if (isRecord(payload) && (
        payload.status === "COMPLETED" ||
        payload.status === "CANCELLED" ||
        payload.paymentStatus === "PAID"
      )) onOrderFinished(orderId);
    };

    socket.on("connect", joinOrders);
    socket.on("order:updated", onOrderUpdated);

    return () => {
      socket.off("connect", joinOrders);
      socket.off("order:updated", onOrderUpdated);
      socket.disconnect();
    };
  }, [onOrderFinished, orderIds, queryClient, qrToken, socketUrl]);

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
    if (order && isFinishedOrder(order)) onOrderFinished(order.id);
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
              {(["PENDING", "CONFIRMED", "PREPARING"] as PublicOrderStatus[]).includes(order.status) && (() => {
                const maxPrep = getEstimatedPrepMinutes(order);
                if (maxPrep === null || maxPrep <= 0) return null;
                const number = new Intl.NumberFormat(locale === "bn" ? "bn-BD" : "en-BD");
                const range = `${number.format(maxPrep)}–${number.format(maxPrep + 5)}`;
                const estimateText = order.status === "PREPARING"
                  ? t("cookingWithEstimate", { range })
                  : t("estimatedTime", { range });
                return (
                  <p className="inline-flex font-mono items-center gap-1.5 rounded-full border border-primary/20 bg-primary/5 px-3 py-1.5 text-xs font-medium text-primary">
                    <Clock className="size-3.5" />
                    {estimateText}
                  </p>
                );
              })()}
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
                      {toFiniteNumber(item.quantity)} × {item.name || item.menuItem?.name || ""}
                    </span>
                    <span className="shrink-0 tabular-nums">
                      {formatMenuPrice(toFiniteNumber(toFiniteNumber(item.price) * toFiniteNumber(item.quantity)), currency, locale)}
                    </span>
                  </div>
                ))}
                <div className="flex justify-between border-t pt-3 font-bold">
                  <span>{t("grandTotal")}</span>
                  <span className="tabular-nums">
                    {formatMenuPrice(toFiniteNumber(order.grandTotal), currency, locale)}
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
