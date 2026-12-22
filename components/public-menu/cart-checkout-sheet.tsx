"use client";

import { useState } from "react";
import { Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { api } from "@/lib/api";
import { formatMenuPrice, getApiErrorStatus } from "@/lib/public-menu";
import type { CartItem } from "@/stores/cart.store";
import type { PublicMenuResponse, PublicOrder } from "@/types/public-menu.types";

interface CartCheckoutSheetProps {
  qrToken: string;
  menu: PublicMenuResponse;
  items: CartItem[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onQuantityChange: (itemId: string, quantity: number) => void;
  onOrderCreated: (order: PublicOrder) => void;
}

export function CartCheckoutSheet({
  qrToken,
  menu,
  items,
  open,
  onOpenChange,
  onQuantityChange,
  onOrderCreated,
}: CartCheckoutSheetProps) {
  const t = useTranslations("publicMenu");
  const empty = useTranslations("emptyState");
  const locale = useLocale();
  const [customerNote, setCustomerNote] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const vatAmount = subtotal * (menu.hotel.vatPercentage / 100);
  const grandTotal = subtotal + vatAmount;

  const placeOrder = useMutation({
    mutationFn: async () => {
      const response = await api.post<PublicOrder>(`/public/orders/${encodeURIComponent(qrToken)}`, {
        items: items.map((item) => ({ menuItemId: item.id, quantity: item.quantity })),
        customerNote: customerNote.trim() || undefined,
        customerName: customerName.trim() || undefined,
        customerPhone: customerPhone.trim() || undefined,
      });
      return response.data;
    },
    onSuccess: (order) => {
      toast.success(t("orderPlaced"));
      setCustomerNote("");
      setCustomerName("");
      setCustomerPhone("");
      onOrderCreated(order);
    },
    onError: (error) => {
      const status = getApiErrorStatus(error);
      if (status === 403) toast.error(t("tableLockedError"));
      else if (status === 429) toast.error(t("rateLimitError"));
      else if (status === 400) toast.error(t("pendingOrdersError"));
      else toast.error(t("orderFailed"));
    },
  });

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="mx-auto max-h-[92dvh] w-full max-w-md gap-0 overflow-y-auto rounded-t-2xl p-0">
        <SheetHeader className="border-b px-5 py-4">
          <SheetTitle>{t("cartTitle")}</SheetTitle>
          <SheetDescription>{t("cartDescription")}</SheetDescription>
        </SheetHeader>
        <div className="space-y-5 px-5 py-4">
          <div className="space-y-3">
            {items.map((item) => (
              <div key={item.id} className="flex items-center gap-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{item.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {formatMenuPrice(item.price, menu.hotel.currency, locale)}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  <Button
                    type="button"
                    variant="outline"
                    size="icon-sm"
                    aria-label={t("decreaseQuantity", { name: item.name })}
                    onClick={() => onQuantityChange(item.id, item.quantity - 1)}
                  >
                    {item.quantity === 1 ? <Trash2 /> : <Minus />}
                  </Button>
                  <span className="w-6 text-center font-semibold tabular-nums">{item.quantity}</span>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon-sm"
                    aria-label={t("increaseQuantity", { name: item.name })}
                    disabled={item.quantity >= 20}
                    onClick={() => onQuantityChange(item.id, item.quantity + 1)}
                  >
                    <Plus />
                  </Button>
                </div>
              </div>
            ))}
            {items.length === 0 && (
              <EmptyState
                compact
                icon={ShoppingBag}
                title={t("emptyCart")}
                description={empty("cartEmptyDescription")}
              />
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="customer-note">{t("customerNote")}</Label>
              <textarea
                id="customer-note"
                value={customerNote}
                onChange={(event) => setCustomerNote(event.target.value)}
                placeholder={t("customerNotePlaceholder")}
                maxLength={500}
                rows={2}
                className="flex min-h-16 w-full resize-y rounded-lg border border-input bg-transparent px-2.5 py-2 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="customer-name">{t("customerNameOptional")}</Label>
              <Input
                id="customer-name"
                value={customerName}
                onChange={(event) => setCustomerName(event.target.value)}
                autoComplete="name"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="customer-phone">{t("customerPhoneOptional")}</Label>
              <Input
                id="customer-phone"
                type="tel"
                value={customerPhone}
                onChange={(event) => setCustomerPhone(event.target.value)}
                autoComplete="tel"
              />
              <p className="text-xs text-muted-foreground">{t("smsPhoneOptional")}</p>
            </div>
          </div>

          <div className="space-y-2 border-t pt-4 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">{t("subtotal")}</span>
              <span className="tabular-nums">{formatMenuPrice(subtotal, menu.hotel.currency, locale)}</span>
            </div>
            {menu.hotel.vatPercentage > 0 && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">
                  {t("vat", { percentage: menu.hotel.vatPercentage })}
                </span>
                <span className="tabular-nums">{formatMenuPrice(vatAmount, menu.hotel.currency, locale)}</span>
              </div>
            )}
            <div className="flex justify-between border-t pt-2 text-base font-bold">
              <span>{t("grandTotal")}</span>
              <span className="tabular-nums">{formatMenuPrice(grandTotal, menu.hotel.currency, locale)}</span>
            </div>
          </div>
          <Button
            type="button"
            className="w-full"
            disabled={items.length === 0 || placeOrder.isPending}
            onClick={() => placeOrder.mutate()}
          >
            <ShoppingBag />
            {placeOrder.isPending ? t("placingOrder") : t("placeOrder")}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
