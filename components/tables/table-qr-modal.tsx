"use client";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { TableQrCard } from "@/components/tables/table-qr-card";
import { toPng } from "html-to-image";
import { api } from "@/lib/api";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Copy, Download, Printer, RefreshCw } from "lucide-react";
import { useTranslations } from "next-intl";
import { createPortal } from "react-dom";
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
{open && table && link && createPortal(
  <div className="single-qr-print-area" aria-hidden="true">
    <TableQrCard
      hotelName={hotelName}
      tableName={table.name}
      link={link}
      scanToOrderLabel={t("scanToOrder")}
      scannerCaption={table.capacity ? `${hotelName} · Camera / QR Scanner` : "Camera / QR Scanner"}
    />
  </div>,
  document.body,
)}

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
