"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { ImageOff, X } from "lucide-react";

interface ImageLightboxProps {
  imageUrl: string;
  alt: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ImageLightbox({
  imageUrl,
  alt,
  open,
  onOpenChange,
}: ImageLightboxProps) {
  const t = useTranslations("shared");
  const [failedImageUrl, setFailedImageUrl] = useState<string | null>(null);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="fixed inset-0 z-[60] flex h-dvh w-full max-w-none translate-x-0 translate-y-0 items-center justify-center rounded-none border-0 bg-black/75 p-4 text-white shadow-none sm:max-w-none"
        onClick={(event) => {
          if (event.target === event.currentTarget) onOpenChange(false);
        }}
      >
        <DialogTitle className="sr-only">{alt || t("imagePreview")}</DialogTitle>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={t("closePreview")}
          className="absolute top-4 right-4 z-10 text-white hover:bg-white/15 hover:text-white"
          onClick={() => onOpenChange(false)}
        >
          <X />
        </Button>
        {failedImageUrl === imageUrl ? (
          <div className="flex flex-col items-center gap-3 text-center text-sm text-white/75">
            <ImageOff className="size-10" aria-hidden="true" />
            <span>{t("imageLoadError")}</span>
          </div>
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={imageUrl}
            alt={alt}
            className="max-h-[85vh] max-w-[92vw] rounded-lg object-contain"
            onError={() => setFailedImageUrl(imageUrl)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
