"use client";

import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { toPng } from "html-to-image";
import { Download, Printer, ReceiptText, Share2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { toast } from "sonner";

export interface ReceiptOrderItem {
  id?: string;
  name?: string;
  menuItem?: { name?: string } | null;
  quantity: number;
  price?: number;
  unitPrice?: number;
}

export interface ReceiptOrder {
  invoiceNumber: string;
  orderType?: "DINE_IN" | "TAKEAWAY";
  table?: { name?: string } | null;
  tableName?: string | null;
  items: ReceiptOrderItem[];
  subTotal?: number;
  vatAmount?: number;
  discount?: number;
  grandTotal: number;
  paymentStatus?: string;
  paymentMethod?: string | null;
  createdAt: string;
}

export interface ReceiptHotel {
  name?: string | null;
  slogan?: string | null;
  address?: string | null;
  phone?: string | null;
}

interface OrderReceiptModalProps {
  order: ReceiptOrder;
  hotel?: ReceiptHotel | null;
  currency?: string;
  iconOnly?: boolean;
}

function getItemPrice(item: ReceiptOrderItem) {
  return item.unitPrice ?? item.price ?? 0;
}

export function OrderReceiptModal({
  order,
  hotel,
  currency = "BDT",
  iconOnly = false,
}: OrderReceiptModalProps) {
  const t = useTranslations("receipt");
  const locale = useLocale();
  const receiptRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [isWorking, setIsWorking] = useState(false);
  const isPaid = order.paymentStatus?.toUpperCase() === "PAID";
  const subtotal =
    order.subTotal ??
    order.items.reduce((sum, item) => sum + getItemPrice(item) * item.quantity, 0);
  const vat = order.vatAmount ?? 0;
  const discount = order.discount ?? 0;
  const money = new Intl.NumberFormat(locale === "bn" ? "bn-BD" : "en-BD", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  });
  const date = new Date(order.createdAt);
  const formattedDate = Number.isNaN(date.getTime())
    ? order.createdAt
    : new Intl.DateTimeFormat(locale === "bn" ? "bn-BD" : "en-BD", {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(date);
  const tableName = order.table?.name ?? order.tableName;
  const orderTypeLabel =
    order.orderType === "DINE_IN"
      ? `${t("dineIn")}${tableName ? ` · ${tableName}` : ""}`
      : t("takeaway");
  const filename = `receipt-${order.invoiceNumber}.png`;
  const summary = [
    `${hotel?.name?.trim() || t("receipt")}`,
    `${t("invoiceNumber")}: ${order.invoiceNumber}`,
    `${t("date")}: ${formattedDate}`,
    ...order.items.map((item) =>
      `${item.quantity} × ${item.menuItem?.name ?? item.name ?? t("item")} — ${money.format(getItemPrice(item) * item.quantity)}`,
    ),
    `${t("grandTotal")}: ${money.format(order.grandTotal)}`,
    `${t("paymentStatus")}: ${isPaid ? t("paid") : t("unpaid")}`,
    t("thankYouNote"),
  ].join("\n");

  async function createReceiptImage() {
    if (!receiptRef.current) {
      throw new Error("Receipt is not available for export.");
    }

    return toPng(receiptRef.current, {
      cacheBust: true,
      pixelRatio: 2,
      backgroundColor: "#ffffff",
    });
  }

  async function downloadReceipt() {
    setIsWorking(true);
    try {
      const image = await createReceiptImage();
      const link = document.createElement("a");
      link.download = filename;
      link.href = image;
      link.click();
    } catch {
      toast.error(t("receiptActionFailed"));
    } finally {
      setIsWorking(false);
    }
  }

  async function printReceipt() {
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      toast.error(t("receiptActionFailed"));
      return;
    }

    try {
      const image = await createReceiptImage();
      const printDocument = printWindow.document;
      printDocument.open();
      printDocument.write(`<!doctype html>
        <html>
          <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1">
            <style>
              @page { margin: 4mm; }
              html, body { margin: 0; padding: 0; background: #fff; }
              body { display: flex; justify-content: center; }
              img { display: block; width: 80mm; max-width: 100%; height: auto; }
            </style>
          </head>
          <body></body>
        </html>`);
      printDocument.close();
      printDocument.documentElement.lang = locale;
      printDocument.title = `${t("receipt")} ${order.invoiceNumber}`;

      const imageElement = printDocument.createElement("img");
      imageElement.alt = t("receipt");
      const imageLoaded = new Promise<void>((resolve, reject) => {
        imageElement.addEventListener("load", () => resolve(), { once: true });
        imageElement.addEventListener(
          "error",
          () => reject(new Error("Could not load receipt image.")),
          { once: true },
        );
      });
      imageElement.src = image;
      printDocument.body.append(imageElement);
      await imageLoaded;

      printWindow.focus();
      printWindow.print();
    } catch {
      printWindow.close();
      toast.error(t("receiptActionFailed"));
    }
  }

  async function shareReceipt() {
    setIsWorking(true);
    try {
      if (typeof navigator.share === "function") {
        let file: File | undefined;
        if (typeof navigator.canShare === "function") {
          try {
            const image = await createReceiptImage();
            const response = await fetch(image);
            const candidate = new File([await response.blob()], filename, {
              type: "image/png",
            });
            if (navigator.canShare({ files: [candidate] })) file = candidate;
          } catch (error) {
            if (error instanceof DOMException && error.name === "AbortError") return;
          }
        }

        if (file) {
          await navigator.share({ title: t("receipt"), text: summary, files: [file] });
        } else {
          await navigator.share({ title: t("receipt"), text: summary });
        }
        toast.success(t("receiptShared"));
        return;
      }

      if (!navigator.clipboard?.writeText) {
        throw new Error("Clipboard access is unavailable.");
      }
      await navigator.clipboard.writeText(summary);
      toast.success(t("receiptShared"));
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      toast.error(t("receiptActionFailed"));
    } finally {
      setIsWorking(false);
    }
  }

  return (
    <>
      <Button
        type="button"
        size={iconOnly ? "icon-sm" : "sm"}
        variant="outline"
        aria-label={t("receipt")}
        title={t("receipt")}
        onClick={() => setOpen(true)}
      >
        <ReceiptText />
        {!iconOnly && t("receipt")}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="receipt-dialog-content max-h-[90dvh] overflow-y-auto sm:max-w-md">
          <DialogHeader className="pr-8">
            <DialogTitle>{t("receipt")}</DialogTitle>
            <DialogDescription>
              {t("invoiceNumber")}: {order.invoiceNumber}
            </DialogDescription>
          </DialogHeader>

          <div
            ref={receiptRef}
            className="receipt-print-root mx-auto w-full max-w-85 bg-white px-5 py-6 font-mono text-[13px] leading-relaxed text-zinc-900"
          >
            <header className="space-y-1 text-center">
              <h2 className="text-lg font-bold leading-tight">
                {hotel?.name?.trim() || t("receipt")}
              </h2>
              {hotel?.slogan && <p className="text-xs">{hotel.slogan}</p>}
              {hotel?.address && <p className="text-xs">{hotel.address}</p>}
              {hotel?.phone && <p className="text-xs">{hotel.phone}</p>}
            </header>

            <div className="my-4 border-y border-dashed border-zinc-400 py-3">
              <div className="flex justify-between gap-3">
                <span>{t("invoiceNumber")}</span>
                <span className="text-right font-bold">{order.invoiceNumber}</span>
              </div>
              <div className="mt-1 flex justify-between gap-3">
                <span>{t("date")}</span>
                <span className="text-right">{formattedDate}</span>
              </div>
              {order.orderType && (
                <div className="mt-1 flex justify-between gap-3">
                  <span>{t("orderType")}</span>
                  <span className="text-right">{orderTypeLabel}</span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-[1fr_auto_auto] gap-x-3 border-b border-dashed border-zinc-400 pb-2 text-xs font-bold uppercase">
              <span>{t("item")}</span>
              <span>{t("quantity")}</span>
              <span className="text-right">{t("price")}</span>
            </div>
            <div className="space-y-2 py-3">
              {order.items.map((item, index) => (
                <div
                  key={item.id ?? `${item.name ?? item.menuItem?.name}-${index}`}
                  className="grid grid-cols-[1fr_auto_auto] gap-x-3"
                >
                  <span className="wrap-break-word">{item.menuItem?.name ?? item.name ?? t("item")}</span>
                  <span className="text-center">{item.quantity}</span>
                  <span className="text-right tabular-nums">
                    {money.format(getItemPrice(item) * item.quantity)}
                  </span>
                </div>
              ))}
            </div>

            <div className="space-y-1 border-t border-dashed border-zinc-400 pt-3">
              <div className="flex justify-between gap-3">
                <span>{t("subtotal")}</span>
                <span className="tabular-nums">{money.format(subtotal)}</span>
              </div>
              {vat > 0 && (
                <div className="flex justify-between gap-3">
                  <span>{t("vat")}</span>
                  <span className="tabular-nums">{money.format(vat)}</span>
                </div>
              )}
              {discount > 0 && (
                <div className="flex justify-between gap-3">
                  <span>{t("discount")}</span>
                  <span className="tabular-nums">−{money.format(discount)}</span>
                </div>
              )}
              <div className="flex justify-between gap-3 border-t border-dashed border-zinc-400 pt-2 text-base font-bold">
                <span>{t("grandTotal")}</span>
                <span className="tabular-nums">{money.format(order.grandTotal)}</span>
              </div>
            </div>

            <div className="mt-4 border-t border-dashed border-zinc-400 pt-3">
              <div className="flex justify-between gap-3">
                <span>{t("paymentStatus")}</span>
                <span className="font-bold">{isPaid ? t("paid") : t("unpaid")}</span>
              </div>
              {isPaid && order.paymentMethod && (
                <div className="mt-1 flex justify-between gap-3">
                  <span>{t("paymentMethod")}</span>
                  <span>{order.paymentMethod.replaceAll("_", " ")}</span>
                </div>
              )}
            </div>

            <footer className="mt-5 space-y-1 text-center">
              <p className="font-semibold">{t("thankYouNote")}</p>
              <p className="text-[10px] text-zinc-500">{t("poweredBy")}</p>
            </footer>
          </div>

          <div className="receipt-actions grid grid-cols-1 gap-2 sm:grid-cols-3">
            <Button type="button" variant="outline" onClick={downloadReceipt} disabled={isWorking}>
              <Download />
              {t("downloadReceipt")}
            </Button>
            <Button type="button" variant="outline" onClick={printReceipt}>
              <Printer />
              {t("printReceipt")}
            </Button>
            <Button type="button" onClick={shareReceipt} disabled={isWorking}>
              <Share2 />
              {t("shareReceipt")}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
