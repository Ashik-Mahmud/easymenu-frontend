"use client";

import { useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { ImagePlus, LoaderCircle, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";

interface UploadResponse {
  url?: unknown;
  imageUrl?: unknown;
}

interface ImageUploadProps {
  id?: string;
  value?: string | null;
  onChange: (value: string) => void;
  onUploadingChange?: (uploading: boolean) => void;
  disabled?: boolean;
}

const MAX_FILE_SIZE = 2 * 1024 * 1024;
const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];

export function ImageUpload({ id, value, onChange, onUploadingChange, disabled = false }: ImageUploadProps) {
  const t = useTranslations("shared");
  const inputRef = useRef<HTMLInputElement>(null);
  const [errorMessage, setErrorMessage] = useState("");

  const upload = useMutation({
    mutationFn: async (file: File) => {
      const body = new FormData();
      body.append("file", file);
      const response = await api.post<UploadResponse>("/uploads/image", body, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      const url = response.data.url ?? response.data.imageUrl;
      if (typeof url !== "string" || !url) throw new Error("Upload response did not contain an image URL.");
      return url;
    },
    onSuccess: (url) => {
      onChange(url);
      setErrorMessage("");
    },
    onMutate: () => onUploadingChange?.(true),
    onSettled: () => onUploadingChange?.(false),
    onError: () => setErrorMessage(t("imageUploadFailed")),
  });

  const chooseFile = (file?: File) => {
    if (!file) return;
    setErrorMessage("");
    if (!ACCEPTED_TYPES.includes(file.type)) {
      setErrorMessage(t("imageInvalidType"));
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      setErrorMessage(t("imageTooLarge"));
      return;
    }
    upload.mutate(file);
  };

  return (
    <div className="space-y-2">
      {value ? (
        <div className="flex items-center gap-3 rounded-xl border p-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={value} alt={t("imagePreview")} className="size-16 rounded-lg border bg-muted object-cover" />
          <div className="min-w-0 flex-1 truncate text-sm text-muted-foreground">{t("imageUploaded")}</div>
          <Button
            type="button"
            size="icon-sm"
            variant="ghost"
            disabled={disabled || upload.isPending}
            aria-label={t("removeImage")}
            onClick={() => { onChange(""); setErrorMessage(""); }}
          >
            <Trash2 />
          </Button>
        </div>
      ) : (
        <button
          type="button"
          className="flex min-h-24 w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed bg-muted/20 p-4 text-sm text-muted-foreground transition-colors hover:border-primary/40 hover:bg-muted/40 disabled:opacity-50"
          disabled={disabled || upload.isPending}
          onClick={() => inputRef.current?.click()}
        >
          {upload.isPending ? <LoaderCircle className="size-5 animate-spin text-primary" /> : <ImagePlus className="size-5 text-primary" />}
          {upload.isPending ? t("imageUploading") : t("chooseImage")}
        </button>
      )}
      <input
        ref={inputRef}
        id={id}
        type="file"
        accept={ACCEPTED_TYPES.join(",")}
        className="sr-only"
        disabled={disabled || upload.isPending}
        onChange={(event) => {
          chooseFile(event.target.files?.[0]);
          event.target.value = "";
        }}
      />
      {errorMessage && <p role="alert" className="text-xs text-destructive">{errorMessage}</p>}
      {!value && <p className="text-xs text-muted-foreground">{t("imageRequirements")}</p>}
    </div>
  );
}
