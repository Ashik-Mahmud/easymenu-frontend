"use client";

import { cn } from "@/lib/utils";
import { QRCodeCanvas } from "qrcode.react";
import type { Ref } from "react";

export function TableQrCard({
  hotelName,
  tableName,
  link,
  scanToOrderLabel,
  scannerCaption = "Camera / QR Scanner",
  qrSize = 200,
  compact = false,
  className,
  cardRef,
  canvasRef,
}: {
  hotelName: string;
  tableName: string;
  link: string;
  scanToOrderLabel: string;
  scannerCaption?: string;
  qrSize?: number;
  compact?: boolean;
  className?: string;
  cardRef?: Ref<HTMLDivElement>;
  canvasRef?: Ref<HTMLCanvasElement>;
}) {
  return (
    <div
      ref={cardRef}
      className={cn(
        "print-card mx-auto w-full max-w-[320px] overflow-hidden rounded-2xl border border-zinc-200 bg-white text-center text-zinc-900 shadow-sm",
        className,
      )}
    >
      <div className="h-1.5 w-full bg-primary" />
      <div className={compact ? "px-3 pt-3 pb-3" : "px-6 pt-5 pb-4"}>
        <p className="text-xs font-semibold tracking-wider text-zinc-500 uppercase">
          {hotelName}
        </p>
        <div className="mx-auto mt-2 flex w-fit max-w-full items-center justify-center rounded-full bg-zinc-900 px-4 py-1 text-sm font-bold tracking-tight text-white">
          <span className="truncate">{tableName}</span>
        </div>
        <div className={cn(
          "relative mx-auto inline-flex items-center justify-center rounded-2xl border border-zinc-100 bg-white shadow-sm",
          compact ? "mt-3 p-2" : "mt-5 p-3",
        )}>
          <span className="pointer-events-none absolute top-0 left-0 h-5 w-5 rounded-tl-xl border-t-[3px] border-l-[3px] border-primary" />
          <span className="pointer-events-none absolute top-0 right-0 h-5 w-5 rounded-tr-xl border-t-[3px] border-r-[3px] border-primary" />
          <span className="pointer-events-none absolute bottom-0 left-0 h-5 w-5 rounded-bl-xl border-b-[3px] border-l-[3px] border-primary" />
          <span className="pointer-events-none absolute right-0 bottom-0 h-5 w-5 rounded-br-xl border-r-[3px] border-b-[3px] border-primary" />
          <QRCodeCanvas
            ref={canvasRef}
            value={link}
            size={qrSize}
            level="H"
            includeMargin
            bgColor="#FFFFFF"
            fgColor="#09090B"
            className="mx-auto block h-auto max-w-full rounded-lg"
          />
        </div>
        <p className="mt-4 text-sm font-bold text-zinc-900">{scanToOrderLabel}</p>
        <p className="mt-0.5 text-[11px] text-zinc-500">{scannerCaption}</p>
      </div>
      <div className="border-t border-dashed border-zinc-200 bg-zinc-50 px-4 py-2">
        <p className="text-[10px] font-medium tracking-wide text-zinc-400">
          Powered by <span className="font-semibold text-zinc-600">EasyMenu</span>
        </p>
      </div>
    </div>
  );
}
