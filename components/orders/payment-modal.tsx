"use client";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api } from "@/lib/api";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";

interface PaymentOrder {
  id: string;
  invoiceNumber: string;
  subTotal: number;
  vatAmount?: number;
  discount?: number;
  grandTotal: number;
}

export function PaymentModal({
  order,
  open,
  onOpenChange,
}: {
  order: PaymentOrder | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const t = useTranslations("liveOps");
  const locale = useLocale();
  const queryClient = useQueryClient();
  const [discount, setDiscount] = useState(order?.discount ?? 0);
  const [paymentMethod, setPaymentMethod] = useState("CASH");

  const subtotal = order?.subTotal ?? 0;
  const vat = order?.vatAmount ?? 0;
  const grandTotal = Math.max(0, subtotal + vat - discount);
  const money = new Intl.NumberFormat(locale === "bn" ? "bn-BD" : "en-BD", {
    style: "currency",
    currency: "BDT",
    maximumFractionDigits: 2,
  });

  const mutation = useMutation({
    mutationFn: () =>
      api.patch(`/orders/${order?.id}/payment`, {
        discount,
        paymentMethod,
      }),
    onSuccess: () => {
      toast.success(t("paymentSettled"));
      void queryClient.invalidateQueries({ queryKey: ["orders"] });
      onOpenChange(false);
    },
    onError: () => toast.error(t("paymentFailed")),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("settleBill")} · {order?.invoiceNumber}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2 rounded-lg border p-3 text-sm ">
            <div className="flex justify-between"><span className="text-muted-foreground">{t("subtotal")}</span><span className="font-mono">{money.format(subtotal)}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">{t("vat")}</span><span className="font-mono">{money.format(vat)}</span></div>
            <div className="flex justify-between border-t pt-2 font-semibold "><span>{t("grandTotal")}</span><span className="font-mono">{money.format(grandTotal)}</span></div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="discount">{t("discountOptional")}</Label>
            <Input id="discount" type="number" min={0} max={subtotal + vat} value={discount} onChange={(event) => setDiscount(Math.max(0, Number(event.target.value) || 0))} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="payment-method">{t("paymentMethod")}</Label>
            <select id="payment-method" className="h-8 w-full rounded-lg border border-input bg-background px-2.5 text-sm" value={paymentMethod} onChange={(event) => setPaymentMethod(event.target.value)}>
              <option value="CASH">{t("paymentCASH")}</option>
              <option value="BKASH">{t("paymentBKASH")}</option>
              <option value="NAGAD">{t("paymentNAGAD")}</option>
              <option value="CARD">{t("paymentCARD")}</option>
            </select>
          </div>
        </div>
        <DialogFooter showCloseButton>
          <Button onClick={() => mutation.mutate()} disabled={!order || mutation.isPending}>
            {mutation.isPending ? t("settling") : t("confirmPayment")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
