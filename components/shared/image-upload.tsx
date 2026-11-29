"use client";

import { useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { ImagePlus, ImageOff, Link2, LoaderCircle, Trash2, Upload } from "lucide-react";
import { useTranslations } from "next-intl";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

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

type InputMode = "upload" | "link";

const MAX_FILE_SIZE = 2 * 1024 * 1024;
const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];

function isManagedImageUrl(value?: string | null) {
  if (!value) return false;
  try {
    const url = new URL(value);
    if (url.protocol !== "http:" && url.protocol !== "https:") return false;
    if (url.hostname === "res.cloudinary.com" || url.hostname.endsWith(".res.cloudinary.com")) return true;
    const apiUrl = process.env.NEXT_PUBLIC_API_URL;
    return Boolean(apiUrl && url.hostname === new URL(apiUrl).hostname);
  } catch {
    return false;
  }
}

function isValidImageUrl(value: string) {
  if (!value.startsWith("http://") && !value.startsWith("https://")) return false;
  try {
    const url = new URL(value);
    return (url.protocol === "http:" || url.protocol === "https:") && Boolean(url.hostname);
  } catch {
    return false;
  }
}

export function ImageUpload({ id, value, onChange, onUploadingChange, disabled = false }: ImageUploadProps) {
  const t = useTranslations("shared");
  const inputRef = useRef<HTMLInputElement>(null);
  const uploadedUrlsRef = useRef(new Set<string>());
  const externalUrlsRef = useRef(new Set<string>());
  const [mode, setMode] = useState<InputMode>("upload");
  const [previewFailedUrl, setPreviewFailedUrl] = useState("");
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
      uploadedUrlsRef.current.add(url);
      externalUrlsRef.current.delete(url);
      setPreviewFailedUrl("");
      setErrorMessage("");
      onChange(url);
    },
    onMutate: () => onUploadingChange?.(true),
    onSettled: () => onUploadingChange?.(false),
    onError: () => setErrorMessage(t("imageUploadFailed")),
  });

  const removeUploadedImage = useMutation({
    mutationFn: (url: string) => api.delete("/uploads/image", { data: { url } }),
    onError: () => setErrorMessage(t("imageDeleteFailed")),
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

  const applyImageUrl = (urlDraft: string) => {
    const nextUrl = urlDraft.trim();
    if (!isValidImageUrl(nextUrl)) {
      setErrorMessage(t("invalidImageUrl"));
      return;
    }
    externalUrlsRef.current.add(nextUrl);
    setPreviewFailedUrl("");
    setErrorMessage("");
    onChange(nextUrl);
  };

  const clearImage = () => {
    const currentValue = value ?? "";
    const shouldDeleteUpload = uploadedUrlsRef.current.has(currentValue)
      || (isManagedImageUrl(currentValue) && !externalUrlsRef.current.has(currentValue));
    uploadedUrlsRef.current.delete(currentValue);
    externalUrlsRef.current.delete(currentValue);
    setErrorMessage("");
    onChange("");
    if (shouldDeleteUpload) removeUploadedImage.mutate(currentValue);
  };

  const busy = disabled || upload.isPending || removeUploadedImage.isPending;

  return (
    <div className="space-y-3">
      <div className="inline-flex w-full rounded-lg border bg-muted/40 p-1 sm:w-auto" role="group" aria-label={t("imageInputMode")}>
        <Button
          type="button"
          size="sm"
          variant={mode === "upload" ? "secondary" : "ghost"}
          className="flex-1 gap-2 sm:flex-none"
          disabled={busy}
          aria-pressed={mode === "upload"}
          onClick={() => { setMode("upload"); setErrorMessage(""); }}
        >
          <Upload className="size-4" />{t("uploadImage")}
        </Button>
        <Button
          type="button"
          size="sm"
          variant={mode === "link" ? "secondary" : "ghost"}
          className="flex-1 gap-2 sm:flex-none"
          disabled={busy}
          aria-pressed={mode === "link"}
          onClick={() => { setMode("link"); setErrorMessage(""); }}
        >
          <Link2 className="size-4" />{t("imageLink")}
        </Button>
      </div>

      {value && (
        <div className="flex items-center gap-3 rounded-xl border bg-card p-3">
          {previewFailedUrl === value ? (
            <div className="grid size-16 shrink-0 place-items-center rounded-lg border bg-muted text-muted-foreground" aria-hidden="true">
              <ImageOff className="size-5" />
            </div>
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={value}
              alt={t("imagePreview")}
              className="size-16 shrink-0 rounded-lg border bg-muted object-cover"
              onError={() => setPreviewFailedUrl(value)}
            />
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{t("imagePreview")}</p>
            {previewFailedUrl === value && <p role="status" className="mt-1 text-xs text-muted-foreground">{t("imageLoadError")}</p>}
          </div>
          <Button
            type="button"
            size="icon-sm"
            variant="ghost"
            disabled={busy}
            aria-label={t("removeImage")}
            onClick={clearImage}
          >
            {removeUploadedImage.isPending ? <LoaderCircle className="animate-spin" /> : <Trash2 />}
          </Button>
        </div>
      )}
      {!value && mode === "upload" && (
        <button
          type="button"
          className="flex min-h-24 w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed bg-muted/20 p-4 text-sm text-muted-foreground transition-colors hover:border-primary/40 hover:bg-muted/40 disabled:opacity-50"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
        >
          {upload.isPending ? <LoaderCircle className="size-5 animate-spin text-primary" /> : <ImagePlus className="size-5 text-primary" />}
          {upload.isPending ? t("imageUploading") : t("chooseImage")}
        </button>
      )}
      {mode === "link" && (
        <ImageLinkInput
          key={value ?? ""}
          id={id}
          value={value ?? ""}
          disabled={busy}
          error={Boolean(errorMessage)}
          onClearError={() => setErrorMessage("")}
          onApply={applyImageUrl}
        />
      )}

      <input
        ref={inputRef}
        id={mode === "upload" ? id : undefined}
        type="file"
        accept={ACCEPTED_TYPES.join(",")}
        className="sr-only"
        disabled={busy}
        onChange={(event) => {
          chooseFile(event.target.files?.[0]);
          event.target.value = "";
        }}
      />
      {errorMessage && <p role="alert" className="text-xs text-destructive">{errorMessage}</p>}
      {!value && mode === "upload" && <p className="text-xs text-muted-foreground">{t("imageRequirements")}</p>}
    </div>
  );
}

function ImageLinkInput({
  id,
  value,
  disabled,
  error,
  onClearError,
  onApply,
}: {
  id?: string;
  value: string;
  disabled: boolean;
  error: boolean;
  onClearError: () => void;
  onApply: (value: string) => void;
}) {
  const t = useTranslations("shared");
  const [draft, setDraft] = useState(value);

  return (
    <div className="flex flex-col gap-2 sm:flex-row">
      <Input
        id={id}
        type="url"
        value={draft}
        placeholder={t("pasteImageUrl")}
        disabled={disabled}
        aria-invalid={error}
        onChange={(event) => { setDraft(event.target.value); onClearError(); }}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            onApply(draft);
          }
        }}
      />
      <Button type="button" className="shrink-0" disabled={disabled || !draft.trim()} onClick={() => onApply(draft)}>
        {t("apply")}
      </Button>
    </div>
  );
}
