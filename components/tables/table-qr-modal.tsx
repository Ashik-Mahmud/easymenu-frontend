"use client";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { api } from "@/lib/api";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Copy, Download, Printer, RefreshCw } from "lucide-react";
import { useTranslations } from "next-intl";
import { QRCodeCanvas } from "qrcode.react";
import { useRef, useState } from "react";
import { toast } from "sonner";

interface TableInfo {
  id: string;
  name: string;
  qrToken: string;
  capacity: number;
}

export function TableQrModal({
  hotelName,
  table,
  open,
  onOpenChange,
  canRegenerate,
}: {
  hotelName: string;
  table: TableInfo | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  canRegenerate: boolean;
}) {
  const t = useTranslations("liveOps");
  const queryClient = useQueryClient();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const link = table && typeof window !== "undefined"
    ? `${window.location.origin}/m/${table.qrToken}`
    : "";

  const regenerate = useMutation({
    mutationFn: () => api.patch(`/tables/${table?.id}/regenerate-qr`),
    onSuccess: () => {
      toast.success(t("qrRegenerated"));
      setConfirmOpen(false);
      void queryClient.invalidateQueries({ queryKey: ["tables"] });
      onOpenChange(false);
    },
    onError: () => toast.error(t("qrRegenerateFailed")),
  });

  const download = () => {
    if (!canvasRef.current) return;
    const anchor = document.createElement("a");
    anchor.href = canvasRef.current.toDataURL("image/png");
    anchor.download = `${table?.name ?? "table"}-qr.png`;
    anchor.click();
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      toast.success(t("linkCopied"));
    } catch {
      toast.error(t("copyFailed"));
    }
  };

  return (
    <>
    <Dialog open={open} onOpenChange={onOpenChange}>
  <DialogContent className="sm:max-w-md">
    <DialogHeader>
      <DialogTitle>{t("tableQr")}</DialogTitle>
      <DialogDescription>{table?.name}</DialogDescription>
    </DialogHeader>

    {table && (
      <div className="print-card mx-auto w-full max-w-[320px] overflow-hidden rounded-2xl border border-zinc-200 bg-white text-center text-zinc-900 shadow-sm">
        {/* Top Accent Strip */}
        <div className="h-1.5 w-full bg-primary" />

        <div className="px-6 pt-5 pb-4">
          {/* Hotel Name */}
          <p className="text-xs font-semibold tracking-wider text-zinc-500 uppercase">
            {hotelName}
          </p>

          {/* Table / Cabin Pill */}
          <div className="mt-2 inline-flex items-center justify-center rounded-full bg-zinc-900 px-4 py-1 text-sm font-bold tracking-tight text-white">
            {table.name}
          </div>

          {/* Framed QR Container with Scanner Corner Brackets */}
          <div className="relative mx-auto mt-5 inline-flex items-center justify-center rounded-2xl border border-zinc-100 bg-white p-3 shadow-sm">
            {/* Corner Brackets */}
            <span className="pointer-events-none absolute top-0 left-0 h-5 w-5 rounded-tl-xl border-t-[3px] border-l-[3px] border-primary" />
            <span className="pointer-events-none absolute top-0 right-0 h-5 w-5 rounded-tr-xl border-t-[3px] border-r-[3px] border-primary" />
            <span className="pointer-events-none absolute bottom-0 left-0 h-5 w-5 rounded-bl-xl border-b-[3px] border-l-[3px] border-primary" />
            <span className="pointer-events-none absolute right-0 bottom-0 h-5 w-5 rounded-br-xl border-r-[3px] border-b-[3px] border-primary" />

            <QRCodeCanvas
              ref={canvasRef}
              value={link}
              size={200}
              level="H"
              includeMargin
              bgColor="#FFFFFF"
              fgColor="#09090B"
              className="mx-auto block h-auto max-w-full rounded-lg"
            />
          </div>

          {/* Call to Action */}
          <p className="mt-4 text-sm font-bold text-zinc-900">
            {t("scanToOrder")}
          </p>
          <p className="mt-0.5 text-[11px] text-zinc-500">
            {table?.capacity ? `${hotelName} · ` : ""}Camera / QR Scanner
          </p>
        </div>

        {/* Footer Brand Strip */}
        <div className="border-t border-dashed border-zinc-200 bg-zinc-50 px-4 py-2">
          <p className="text-[10px] font-medium tracking-wide text-zinc-400">
            Powered by <span className="font-semibold text-zinc-600">EasyMenu</span>
          </p>
        </div>
      </div>
    )}

    {/* Organized Action Footer */}
    <div className="flex flex-col gap-2 pt-1">
      <div className="grid grid-cols-3 gap-2">
        <Button type="button" variant="outline" size="sm" onClick={download} className="w-full gap-1.5">
          <Download className="h-3.5 w-3.5" />
          <span className="truncate">{t("downloadPng")}</span>
        </Button>
        <Button type="button" variant="outline" size="sm" onClick={() => window.print()} className="w-full gap-1.5">
          <Printer className="h-3.5 w-3.5" />
          <span className="truncate">{t("printQr")}</span>
        </Button>
        <Button type="button" variant="outline" size="sm" onClick={copy} className="w-full gap-1.5">
          <Copy className="h-3.5 w-3.5" />
          <span className="truncate">{t("copyLink")}</span>
        </Button>
      </div>

      {canRegenerate && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => setConfirmOpen(true)}
          className="w-full gap-1.5 text-destructive hover:bg-destructive/10 hover:text-destructive"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          {t("regenerateQr")}
        </Button>
      )}
    </div>
  </DialogContent>
</Dialog>

<Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
  <DialogContent className="sm:max-w-sm">
    <DialogHeader>
      <DialogTitle>{t("regenerateQr")}</DialogTitle>
      <DialogDescription>{t("regenerateQrDescription")}</DialogDescription>
    </DialogHeader>
    <DialogFooter showCloseButton>
      <Button
        variant="destructive"
        disabled={regenerate.isPending}
        onClick={() => regenerate.mutate()}
      >
        {t("regenerateQr")}
      </Button>
    </DialogFooter>
  </DialogContent>
</Dialog>
    </>
  );
}
