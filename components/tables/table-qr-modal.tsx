"use client";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { TableQrCard } from "@/components/tables/table-qr-card";
import { toPng } from "html-to-image";
import { api } from "@/lib/api";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Copy, Download, Printer, RefreshCw } from "lucide-react";
import { useTranslations } from "next-intl";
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
  const cardRef = useRef<HTMLDivElement>(null);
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
  const downloadCard = async () => {
    if (!cardRef.current || !table) return;
    try {
      const dataUrl = await toPng(cardRef.current, { pixelRatio: 3, cacheBust: true });
      const anchor = document.createElement("a");
      const slug = table.name.trim().toLowerCase()
        .replace(/[^\p{L}\p{N}]+/gu, "-")
        .replace(/^-|-$/g, "") || "table";
      anchor.href = dataUrl;
      anchor.download = `qr-card-${slug}.png`;
      anchor.click();
    } catch {
      toast.error(t("qrCardDownloadFailed"));
    }
  };
  const printCard = async () => {
    if (!cardRef.current || !table) return;
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      toast.error(t("qrPrintFailed"));
      return;
    }

    try {
      const dataUrl = await toPng(cardRef.current, { pixelRatio: 3, cacheBust: true });
      const printDocument = printWindow.document;
      printDocument.open();
      printDocument.write("<!doctype html><html><head><meta charset=\"utf-8\"><title></title></head><body></body></html>");
      printDocument.close();
      printDocument.title = table.name;

      const style = printDocument.createElement("style");
      style.textContent = "@page { size: auto; margin: 12mm; } html, body { margin: 0; padding: 0; } img { display: block; width: 320px; max-width: 100%; height: auto; margin: 0 auto; }";
      printDocument.head.append(style);

      const image = printDocument.createElement("img");
      image.alt = table.name;
      image.onload = () => {
        printWindow.focus();
        printWindow.print();
      };
      image.onerror = () => {
        printWindow.close();
        toast.error(t("qrPrintFailed"));
      };
      printWindow.onafterprint = () => printWindow.close();
      image.src = dataUrl;
      printDocument.body.append(image);
    } catch {
      printWindow.close();
      toast.error(t("qrPrintFailed"));
    }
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
      <div className="single-qr-card-preview">
        <TableQrCard
          cardRef={cardRef}
          canvasRef={canvasRef}
          hotelName={hotelName}
          tableName={table.name}
          link={link}
          scanToOrderLabel={t("scanToOrder")}
          scannerCaption={table.capacity ? `${hotelName} · Camera / QR Scanner` : "Camera / QR Scanner"}
        />
      </div>
    )}

    {/* Organized Action Footer */}
    <div className="flex flex-col gap-2 pt-1">
      <div className="grid grid-cols-2 gap-2">
        <Button type="button" variant="outline" size="sm" onClick={download} className="w-full gap-1.5">
          <Download className="h-3.5 w-3.5" />
          <span className="truncate">{t("downloadRawQr")}</span>
        </Button>
        <Button type="button" variant="outline" size="sm" onClick={() => void downloadCard()} className="w-full gap-1.5">
          <Download className="h-3.5 w-3.5" />
          <span className="truncate">{t("downloadQrCard")}</span>
        </Button>
        <Button type="button" variant="outline" size="sm" onClick={() => void printCard()} className="w-full gap-1.5">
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
