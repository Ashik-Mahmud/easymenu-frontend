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
import { useMemo, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { useTranslations } from "next-intl";
import { Printer } from "lucide-react";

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
}: {
  tables: TableInfo[];
  columns: 2 | 3;
  hotelName: string;
  origin: string;
  scanToOrderLabel: string;
  cutAlongLinesLabel: string;
}) {
  return (
    <div className={`bulk-qr-grid bulk-qr-grid-${columns} grid ${columns === 2 ? "grid-cols-2" : "grid-cols-3"} gap-3 sm:gap-4`}>
      {tables.map((table) => (
        <article key={table.id} className="bulk-qr-card border border-dashed border-zinc-300 bg-white p-1.5">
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

  return (
    <>
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="bulk-qr-print-dialog max-h-[92dvh] overflow-y-auto sm:max-w-5xl">
        <DialogHeader>
          <DialogTitle>{t("bulkQrTitle")}</DialogTitle>
          <DialogDescription>{t("bulkQrDescription")}</DialogDescription>
        </DialogHeader>

        <div className="bulk-qr-print-controls space-y-4">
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
            />
          ) : (
            <p className="py-10 text-center text-sm text-zinc-500">{t("selectedCount", { selected: 0, total: tables.length })}</p>
          )}
        </div>

        <DialogFooter className="bulk-qr-print-controls">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>{t("close")}</Button>
          <Button type="button" onClick={() => window.print()} disabled={selectedTables.length === 0}>
            <Printer />
            {t("printSelected")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
    {open && origin && createPortal(
      <div className="bulk-qr-print-area" aria-hidden="true">
        <QrCardsGrid
          tables={selectedTables}
          columns={columns}
          hotelName={hotelName}
          origin={origin}
          scanToOrderLabel={t("scanToOrder")}
          cutAlongLinesLabel={t("cutAlongLines")}
        />
      </div>,
      document.body,
    )}
    </>
  );
}
