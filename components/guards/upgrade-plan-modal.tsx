"use client";

import { Lock } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { create } from "zustand";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

interface UpgradeModalState {
  open: boolean;
  featureName?: string;
  setOpen: (open: boolean, featureName?: string) => void;
}

export const useUpgradeModalStore = create<UpgradeModalState>((set) => ({
  open: false,
  featureName: undefined,
  setOpen: (open, featureName) => set({ open, featureName }),
}));

export function UpgradePlanModal() {
  const t = useTranslations("subscription");
  const router = useRouter();
  const { open, featureName, setOpen } = useUpgradeModalStore();

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => setOpen(nextOpen)}>
      <DialogContent>
        <DialogHeader>
          <div className="mx-auto mb-2 grid size-12 place-items-center rounded-full bg-primary/10 text-primary">
            <Lock className="size-5" />
          </div>
          <DialogTitle>{t("upgradeTitle")}</DialogTitle>
          <DialogDescription>
            {featureName ? `${featureName}: ${t("upgradeDescription")}` : t("upgradeDescription")}
          </DialogDescription>
        </DialogHeader>
        <Button
          onClick={() => {
            setOpen(false);
            router.push("/dashboard/subscription");
          }}
        >
          {t("upgradeButton")}
        </Button>
      </DialogContent>
    </Dialog>
  );
}
