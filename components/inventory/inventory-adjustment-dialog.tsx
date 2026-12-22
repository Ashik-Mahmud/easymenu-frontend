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
import { Label } from "@/components/ui/label";
import type {
  InventoryItem,
  StockAdjustmentMode,
  StockAdjustmentPayload,
  StockAdjustmentReason,
} from "@/types/inventory.types";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

interface AdjustmentFormValues {
  quantity: number;
  reason: StockAdjustmentReason;
  note: string;
}

interface InventoryAdjustmentDialogProps {
  open: boolean;
  item: InventoryItem | null;
  isSaving: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (payload: StockAdjustmentPayload) => Promise<void>;
  onError: (error: unknown) => void;
}

export function InventoryAdjustmentDialog({
  open,
  item,
  isSaving,
  onOpenChange,
  onSubmit,
  onError,
}: InventoryAdjustmentDialogProps) {
  const t = useTranslations("modules.inventory");
  const shared = useTranslations("shared");
  const [mode, setMode] = useState<StockAdjustmentMode>("DEDUCT");
  const schema = useMemo(
    () =>
      z.object({
        quantity: z.number().min(0, t("invalidQuantity")),
        reason: z.enum(["USED", "WASTE", "CORRECTION"]),
        note: z.string(),
      }).superRefine((values, context) => {
        if (mode === "DEDUCT" && values.quantity <= 0) {
          context.addIssue({
            code: "custom",
            path: ["quantity"],
            message: t("deductQuantityRequired"),
          });
        }
      }),
    [mode, t],
  );
  const form = useForm<AdjustmentFormValues>({
    resolver: zodResolver(schema),
    defaultValues: { quantity: 0, reason: "USED", note: "" },
  });
  const submit = form.handleSubmit(async (values) => {
    try {
      await onSubmit({
        ...values,
        mode,
        note: values.note.trim() || undefined,
      });
    } catch (error) {
      onError(error);
    }
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{t("adjustTitle")}</DialogTitle>
          <DialogDescription>
            {item ? t("adjustDescription", { name: item.name }) : ""}
          </DialogDescription>
        </DialogHeader>
        <form className="space-y-4" onSubmit={submit}>
          <div className="grid grid-cols-2 gap-2 rounded-xl bg-muted p-1">
            {(["DEDUCT", "SET_ACTUAL"] as const).map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={mode === value}
                className={`min-h-10 rounded-lg px-3 text-sm font-medium transition-colors ${
                  mode === value
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
                onClick={() => {
                  setMode(value);
                  form.clearErrors("quantity");
                }}
              >
                {value === "DEDUCT" ? t("deductUsed") : t("setActualRemaining")}
              </button>
            ))}
          </div>
          <p className="text-sm text-muted-foreground">
            {t("currentStockValue", {
              quantity: item?.currentStock ?? 0,
              unit: item ? t(`units.${item.unit}`) : "",
            })}
          </p>
          <div className="space-y-2">
            <Label htmlFor="inventory-adjust-quantity">
              {mode === "DEDUCT" ? t("quantityToDeduct") : t("actualRemaining")}
            </Label>
            <Input
              id="inventory-adjust-quantity"
              type="number"
              min={mode === "DEDUCT" ? "0.001" : "0"}
              step="0.001"
              {...form.register("quantity", { valueAsNumber: true })}
            />
            {form.formState.errors.quantity?.message && (
              <p role="alert" className="text-xs text-destructive">
                {form.formState.errors.quantity.message}
              </p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="inventory-adjust-reason">{t("reason")}</Label>
            <select
              id="inventory-adjust-reason"
              className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm"
              {...form.register("reason")}
            >
              {(["USED", "WASTE", "CORRECTION"] as const).map((reason) => (
                <option key={reason} value={reason}>{t(`reasons.${reason}`)}</option>
              ))}
            </select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="inventory-adjust-note">{t("noteOptional")}</Label>
            <textarea
              id="inventory-adjust-note"
              rows={3}
              maxLength={300}
              className="w-full resize-y rounded-lg border border-input bg-transparent px-2.5 py-2 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
              {...form.register("note")}
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              {shared("cancel")}
            </Button>
            <Button type="submit" disabled={isSaving}>
              {isSaving ? shared("saving") : t("saveAdjustment")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
