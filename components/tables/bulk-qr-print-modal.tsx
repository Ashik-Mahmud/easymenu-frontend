"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { TableQrCard } from "@/components/tables/table-qr-card";
import { toPng } from "html-to-image";
import { useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { Printer } from "lucide-react";
import { toast } from "sonner";

interface TableInfo {
  id: string;
  name: string;
  qrToken: string;
  capacity?: number;
}

const subscribeToOrigin = () => () => {};
const getOriginSnapshot = () => window.location.origin;
const getServerOriginSnapshot = () => "";

function QrCardsGrid({
  tables,
  columns,
  hotelName,
  origin,
  scanToOrderLabel,
  cutAlongLinesLabel,
  onCardRef,
}: {
  tables: TableInfo[];
  columns: 2 | 3;
  hotelName: string;
  origin: string;
  scanToOrderLabel: string;
  cutAlongLinesLabel: string;
  onCardRef?: (tableId: string, element: HTMLElement | null) => void;
}) {
  return (
    <div className={`grid ${columns === 2 ? "grid-cols-2" : "grid-cols-3"} gap-3 sm:gap-4`}>
      {tables.map((table) => (
        <article
          key={table.id}
          ref={(element) => onCardRef?.(table.id, element)}
          className="border border-dashed border-zinc-300 bg-white p-1.5"
        >
          <TableQrCard
            hotelName={hotelName}
            tableName={table.name}
            link={`${origin}/m/${table.qrToken}`}
            scanToOrderLabel={scanToOrderLabel}
            scannerCaption={table.capacity ? `${hotelName} · Camera / QR Scanner` : "Camera / QR Scanner"}
            qrSize={columns === 2 ? 156 : 118}
            compact
            className="max-w-none shadow-none"
          />
          <p className="cut-guide-caption mt-1 text-center text-[8px] tracking-wide text-zinc-400 uppercase">
            {cutAlongLinesLabel}
          </p>
        </article>
      ))}
    </div>
  );
}

export function BulkQrPrintModal({
  hotelName,
  tables,
  open,
  onOpenChange,
  isLoading = false,
  isError = false,
}: {
  hotelName: string;
  tables: TableInfo[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isLoading?: boolean;
  isError?: boolean;
}) {
  const t = useTranslations("liveOps");
  const common = useTranslations("common");
  const [selectedIds, setSelectedIds] = useState<string[] | null>(null);
  const [from, setFrom] = useState(1);
  const [to, setTo] = useState<number | null>(null);
  const [columns, setColumns] = useState<2 | 3>(2);
  const [isPrinting, setIsPrinting] = useState(false);
  const cardRefs = useRef(new Map<string, HTMLElement>());
  const origin = useSyncExternalStore(subscribeToOrigin, getOriginSnapshot, getServerOriginSnapshot);
  const selectedSet = useMemo(
    () => new Set(selectedIds ?? tables.map((table) => table.id)),
    [selectedIds, tables],
  );
  const selectedTables = selectedIds === null
    ? tables
    : tables.filter((table) => selectedSet.has(table.id));
  const allSelected = tables.length > 0 && selectedTables.length === tables.length;

  const toggleAll = () => {
    setSelectedIds(allSelected ? [] : null);
  };

  const applyRange = () => {
    if (tables.length === 0) {
      setSelectedIds([]);
      return;
    }

    const first = Math.min(Math.max(Math.floor(from) || 1, 1), tables.length);
    const last = Math.min(Math.max(Math.floor(to ?? tables.length) || 1, 1), tables.length);
    const start = Math.min(first, last);
    const end = Math.max(first, last);
    setSelectedIds(tables.slice(start - 1, end).map((table) => table.id));
    setFrom(start);
    setTo(end);
  };

  const toggleTable = (tableId: string) => {
    setSelectedIds((current) => {
      const currentIds = current ?? tables.map((table) => table.id);
      return currentIds.includes(tableId)
        ? currentIds.filter((id) => id !== tableId)
        : [...currentIds, tableId];
    });
  };

  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen) {
      setSelectedIds(null);
      setFrom(1);
      setTo(null);
    }
    onOpenChange(nextOpen);
  };

  const printSelected = async () => {
    if (selectedTables.length === 0 || isPrinting) return;
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      toast.error(t("qrPrintFailed"));
      return;
    }

    setIsPrinting(true);
    try {
      const cardImages: string[] = [];
      for (const table of selectedTables) {
        const element = cardRefs.current.get(table.id);
        if (!element) throw new Error(`Missing QR card for table ${table.id}`);
        cardImages.push(await toPng(element, { pixelRatio: 3, cacheBust: true }));
      }

      const printDocument = printWindow.document;
      printDocument.open();
      printDocument.write("<!doctype html><html><head><meta charset=\"utf-8\"><title></title></head><body></body></html>");
      printDocument.close();
      printDocument.title = t("bulkQrTitle");

      const style = printDocument.createElement("style");
      style.textContent = `@page { size: A4; margin: 10mm; } html, body { margin: 0; padding: 0; } * { box-sizing: border-box; print-color-adjust: exact; -webkit-print-color-adjust: exact; } .qr-grid { display: grid; grid-template-columns: repeat(${columns}, minmax(0, 1fr)); gap: 4mm; align-items: start; } .qr-card { width: 100%; height: auto; display: block; break-inside: avoid; page-break-inside: avoid; }`;
      printDocument.head.append(style);

      const grid = printDocument.createElement("main");
      grid.className = "qr-grid";
      const imageLoads = selectedTables.map((table, index) => {
        const card = printDocument.createElement("img");
        card.className = "qr-card";
        card.alt = table.name;
        grid.append(card);
        return new Promise<void>((resolve, reject) => {
          card.onload = () => resolve();
          card.onerror = () => reject(new Error(`Could not load QR card for table ${table.id}`));
          card.src = cardImages[index];
        });
      });
      printDocument.body.append(grid);
      await Promise.all(imageLoads);
      printWindow.onafterprint = () => printWindow.close();
      printWindow.focus();
      printWindow.print();
    } catch {
      printWindow.close();
      toast.error(t("qrPrintFailed"));
    } finally {
      setIsPrinting(false);
    }
  };

  return (
    <>
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-5xl">
        <DialogHeader>
          <DialogTitle>{t("bulkQrTitle")}</DialogTitle>
          <DialogDescription>{t("bulkQrDescription")}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex flex-wrap items-end gap-3">
            <Button type="button" variant="outline" size="sm" onClick={toggleAll} disabled={tables.length === 0 || isLoading}>
              {allSelected ? t("clearAll") : t("selectAll")}
            </Button>

            <div className="grid flex-1 grid-cols-2 gap-2 sm:max-w-xs">
              <label className="space-y-1 text-xs text-muted-foreground">
                <span>{t("rangeFrom")}</span>
                <Input
                  type="number"
                  min={1}
                  max={Math.max(tables.length, 1)}
                  value={from}
                  disabled={tables.length === 0 || isLoading}
                  onChange={(event) => setFrom(Number(event.target.value) || 1)}
                />
              </label>
              <label className="space-y-1 text-xs text-muted-foreground">
                <span>{t("rangeTo")}</span>
                <Input
                  type="number"
                  min={1}
                  max={Math.max(tables.length, 1)}
                  value={to ?? Math.max(1, tables.length)}
                  disabled={tables.length === 0 || isLoading}
                  onChange={(event) => setTo(Number(event.target.value) || 1)}
                />
              </label>
            </div>
            <Button type="button" variant="outline" size="sm" onClick={applyRange} disabled={tables.length === 0 || isLoading}>
              {t("applyRange")}
            </Button>

            <label className="space-y-1 text-xs text-muted-foreground">
              <span>{t("cardsPerRow")}</span>
              <select
                aria-label={t("cardsPerRow")}
                className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm text-foreground"
                value={columns}
                onChange={(event) => setColumns(Number(event.target.value) as 2 | 3)}
              >
                <option value={2}>{t("twoPerRow")}</option>
                <option value={3}>{t("threePerRow")}</option>
              </select>
            </label>

            <span className="rounded-full bg-muted px-3 py-1.5 text-xs font-medium tabular-nums">
              {t("selectedCount", { selected: selectedTables.length, total: tables.length })}
            </span>
          </div>

          <div className="max-h-32 overflow-y-auto rounded-lg border bg-muted/20 p-2">
            {isLoading ? (
              <p className="p-2 text-sm text-muted-foreground">{common("loading")}</p>
            ) : isError ? (
              <p role="alert" className="p-2 text-sm text-destructive">{t("loadErrorDescription")}</p>
            ) : tables.length ? (
              <div className="flex flex-wrap gap-2">
                {tables.map((table, index) => (
                  <label key={table.id} className="inline-flex cursor-pointer items-center gap-2 rounded-full border bg-background px-3 py-1.5 text-xs">
                    <input
                      type="checkbox"
                      checked={selectedSet.has(table.id)}
                      onChange={() => toggleTable(table.id)}
                      className="size-3.5 accent-primary"
                    />
                    <span className="tabular-nums">{index + 1}.</span>
                    <span>{table.name}</span>
                  </label>
                ))}
              </div>
            ) : (
              <p className="p-2 text-sm text-muted-foreground">{t("noTables")}</p>
            )}
          </div>
        </div>

        <div className="bulk-qr-preview-area max-h-[42dvh] overflow-y-auto rounded-xl bg-zinc-100 p-3">
          {selectedTables.length ? (
            <QrCardsGrid
              tables={selectedTables}
              columns={columns}
              hotelName={hotelName}
              origin={origin}
              scanToOrderLabel={t("scanToOrder")}
              cutAlongLinesLabel={t("cutAlongLines")}
              onCardRef={(tableId, element) => {
                if (element) cardRefs.current.set(tableId, element);
                else cardRefs.current.delete(tableId);
              }}
            />
          ) : (
            <p className="py-10 text-center text-sm text-zinc-500">{t("selectedCount", { selected: 0, total: tables.length })}</p>
          )}
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>{t("close")}</Button>
          <Button type="button" onClick={() => void printSelected()} disabled={selectedTables.length === 0 || isPrinting}>
            <Printer />
            {t("printSelected")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
    </>
  );
}
