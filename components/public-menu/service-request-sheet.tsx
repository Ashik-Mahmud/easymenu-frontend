"use client";

import { Button } from "@/components/ui/button";
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
} from "@/components/ui/sheet";
import { api } from "@/lib/api";
import { getApiErrorStatus } from "@/lib/public-menu";
import type { PublicServiceRequestType } from "@/types/public-menu.types";
import { useMutation } from "@tanstack/react-query";
import { BellRing, CreditCard, Droplets, PaperBag, Sparkles } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

const requests = [
  { type: "CALL_WAITER", icon: BellRing },
  { type: "REQUEST_BILL", icon: CreditCard },
  { type: "NEED_WATER", icon: Droplets },
  { type: "NEED_TISSUE", icon: PaperBag },
  { type: "CLEAN_TABLE", icon: Sparkles },
] as const satisfies readonly { type: PublicServiceRequestType; icon: typeof BellRing }[];

interface ServiceRequestSheetProps {
  qrToken: string;
  canOrder: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ServiceRequestSheet({
  qrToken,
  canOrder,
  open,
  onOpenChange,
}: ServiceRequestSheetProps) {
  const t = useTranslations("publicMenu");
  const request = useMutation({
    mutationFn: async (type: PublicServiceRequestType) =>
      api.post(`/public/service-requests/${encodeURIComponent(qrToken)}`, { type }),
    onSuccess: () => {
      toast.success(t("serviceRequestSent"));
      onOpenChange(false);
    },
    onError: (error) => {
      const status = getApiErrorStatus(error);
      if (status === 409) toast.info(t("serviceAlreadyNotified"));
      else if (status === 429) toast.info(t("serviceCooldown"));
      else if (status === 403) toast.error(t("tableLockedError"));
      else toast.error(t("serviceRequestFailed"));
    },
  });

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="mx-auto w-full max-w-md rounded-t-2xl p-0">
        <SheetHeader className="border-b px-5 py-4">
          <SheetTitle>{t("serviceTitle")}</SheetTitle>
          <SheetDescription>{t("serviceDescription")}</SheetDescription>
        </SheetHeader>
        <div className="grid grid-cols-2 gap-3 p-5">
          {requests.map(({ type, icon: Icon }, index) => (
            <Button
              key={type}
              type="button"
              variant="outline"
              className={`h-auto min-h-28 flex-col gap-3 whitespace-normal py-4 ${index === requests.length - 1 ? "col-span-2" : ""}`}
              disabled={!canOrder || request.isPending}
              onClick={() => request.mutate(type)}
            >
              <span className="grid size-11 place-items-center rounded-full bg-primary/10 text-primary">
                <Icon className="size-5" />
              </span>
              <span className="text-center">{t(`serviceTypes.${type}`)}</span>
            </Button>
          ))}
          {!canOrder && (
            <p className="col-span-2 rounded-lg bg-amber-500/10 px-3 py-2 text-center text-sm text-amber-800 dark:text-amber-300">
              {t("tableLocked")}
            </p>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
