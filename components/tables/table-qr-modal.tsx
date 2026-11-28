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
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>{t("tableQr")}</DialogTitle>
            <DialogDescription>{table?.name}</DialogDescription>
          </DialogHeader>
          {table && (
            <div className="print-card mx-auto w-full rounded-xl border bg-white p-6 text-center text-black">
              <p className="mb-2 text-sm font-semibold">{hotelName}</p>
              <p className="mb-4 text-lg font-bold">{table.name}</p>
              <QRCodeCanvas ref={canvasRef} value={link} size={220} level="H" includeMargin className="mx-auto h-auto max-w-full" />
              <p className="mt-4 font-medium">{t("scanToOrder")}</p>
            </div>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={download}><Download />{t("downloadPng")}</Button>
            <Button type="button" variant="outline" onClick={() => window.print()}><Printer />{t("printQr")}</Button>
            <Button type="button" variant="outline" onClick={copy}><Copy />{t("copyLink")}</Button>
            {canRegenerate && <Button type="button" variant="destructive" onClick={() => setConfirmOpen(true)}><RefreshCw />{t("regenerateQr")}</Button>}
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader><DialogTitle>{t("regenerateQr")}</DialogTitle><DialogDescription>{t("regenerateQrDescription")}</DialogDescription></DialogHeader>
          <DialogFooter showCloseButton>
            <Button variant="destructive" disabled={regenerate.isPending} onClick={() => regenerate.mutate()}>{t("regenerateQr")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
