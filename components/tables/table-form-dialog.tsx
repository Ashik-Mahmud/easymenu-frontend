"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface TableInfo { id: string; name: string; capacity: number }

export function TableFormDialog({
  table,
  open,
  onOpenChange,
}: {
  table: TableInfo | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const t = useTranslations("liveOps");
  const queryClient = useQueryClient();
  const [name, setName] = useState(table?.name ?? "");
  const [capacity, setCapacity] = useState(table?.capacity ?? 4);

  const mutation = useMutation({
    mutationFn: () => table
      ? api.patch(`/tables/${table.id}`, { name: name.trim(), capacity })
      : api.post("/tables", { name: name.trim(), capacity }),
    onSuccess: () => {
      toast.success(table ? t("tableUpdated") : t("tableAdded"));
      void queryClient.invalidateQueries({ queryKey: ["tables"] });
      onOpenChange(false);
    },
    onError: () => toast.error(table ? t("tableUpdateFailed") : t("tableAddFailed")),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader><DialogTitle>{table ? t("editTable") : t("addTable")}</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2"><Label htmlFor="table-name">{t("tableName")}</Label><Input id="table-name" value={name} onChange={(event) => setName(event.target.value)} /></div>
          <div className="space-y-2"><Label htmlFor="table-capacity">{t("capacity")}</Label><Input id="table-capacity" type="number" min={1} value={capacity} onChange={(event) => setCapacity(Math.max(1, Number(event.target.value) || 1))} /></div>
        </div>
        <DialogFooter showCloseButton>
          <Button disabled={!name.trim() || mutation.isPending} onClick={() => mutation.mutate()}>{mutation.isPending ? t("saving") : t("save")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
