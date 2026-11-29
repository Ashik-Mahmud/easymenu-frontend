"use client";

import { ImageUpload } from "@/components/shared/image-upload";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Controller, useForm, type DefaultValues, type FieldValues, type Path } from "react-hook-form";
import type { ZodType } from "zod";

export interface FormField<T extends FieldValues> {
  name: Path<T>;
  label: string;
  type?: "text" | "email" | "tel" | "password" | "number" | "date" | "datetime" | "textarea" | "select" | "checkbox" | "image";
  placeholder?: string;
  options?: Array<{ value: string; label: string }>;
  step?: string;
}

interface FormDialogProps<T extends FieldValues> {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  submitLabel: string;
  schema: ZodType<T, T>;
  defaultValues: DefaultValues<T>;
  fields: FormField<T>[];
  onSubmit: (values: T) => Promise<void>;
  onError: (error: unknown) => void;
}

export function FormDialog<T extends FieldValues>({
  open,
  onOpenChange,
  title,
  description,
  submitLabel,
  schema,
  defaultValues,
  fields,
  onSubmit,
  onError,
}: FormDialogProps<T>) {
  const shared = useTranslations("shared");
  const form = useForm<T, unknown, T>({
    resolver: zodResolver<T, unknown, T>(schema),
    defaultValues,
  });
  const [imageUploading, setImageUploading] = useState(false);

  const close = (nextOpen: boolean) => {
    if (!nextOpen) form.reset(defaultValues);
    onOpenChange(nextOpen);
  };
  const submit = form.handleSubmit(async (values) => {
    try {
      await onSubmit(values);
      form.reset(defaultValues);
      onOpenChange(false);
    } catch (error) {
      onError(error);
    }
  });

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        <form className="space-y-4" onSubmit={submit}>
          {fields.map((field) => {
            const id = `managed-form-${String(field.name).replaceAll(".", "-")}`;
            const error = form.getFieldState(field.name).error;
            const registration = form.register(field.name, {
              valueAsNumber: field.type === "number",
            });

            return (
              <div key={String(field.name)} className="space-y-2">
                {field.type === "checkbox" ? (
                  <label htmlFor={id} className="flex items-center gap-2 text-sm font-medium">
                    <input id={id} type="checkbox" className="size-4 accent-primary" {...form.register(field.name)} />
                    {field.label}
                  </label>
                ) : (
                  <Label htmlFor={id}>{field.label}</Label>
                )}
                {field.type === "textarea" ? (
                  <textarea
                    id={id}
                    placeholder={field.placeholder}
                    rows={3}
                    className="w-full resize-y rounded-lg border border-input bg-transparent px-2.5 py-2 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
                    {...registration}
                  />
                ) : field.type === "image" ? (
                  <Controller
                    name={field.name}
                    control={form.control}
                    render={({ field: imageField }) => (
                      <ImageUpload
                        id={id}
                        value={imageField.value as string | undefined}
                        onChange={imageField.onChange}
                        onUploadingChange={setImageUploading}
                      />
                    )}
                  />
                ) : field.type === "select" ? (
                  <select
                    id={id}
                    className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm"
                    {...registration}
                  >
                    {field.options?.map((option) => (
                      <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
                  </select>
                ) :  field.type === "datetime" ? (
                  <Input
                    id={id}
                    type="datetime-local"
                    step={field.step}
                    placeholder={field.placeholder}
                    {...registration}
                  />
                ) : field.type !== "checkbox" ? (
                  <Input
                    id={id}
                    type={field.type ?? "text"}
                    step={field.step}
                    placeholder={field.placeholder}
                    {...registration}
                  />
                ) : null}
                {error?.message && <p role="alert" className="text-xs text-destructive">{error.message}</p>}
              </div>
            );
          })}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => close(false)}>{shared("cancel")}</Button>
            <Button type="submit" disabled={form.formState.isSubmitting || imageUploading}>
              {form.formState.isSubmitting ? shared("saving") : submitLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
