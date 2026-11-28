"use client";

import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ImageUpload } from "@/components/shared/image-upload";
import { api } from "@/lib/api";
import { useAuthStore } from "@/stores/auth.store";

interface HotelSettings {
  name: string;
  slogan?: string | null;
  phone: string;
  address?: string | null;
  logoUrl?: string | null;
  currency: string;
  vatPercentage: number;
  requireTableUnlock: boolean;
}

interface SettingsValues {
  name: string;
  slogan: string;
  phone: string;
  address: string;
  logoUrl: string;
  currency: string;
  vatPercentage: number;
  requireTableUnlock: boolean;
}

export default function HotelSettingsPage() {
  const t = useTranslations("modules.settings");
  const labels = useTranslations("management");
  const shared = useTranslations("shared");
  const { isHydrated, accessToken, user } = useAuthStore();
  const queryClient = useQueryClient();
  const [logoUploading, setLogoUploading] = useState(false);
  const schema = z.object({
    name: z.string().trim().min(1, labels("required")),
    slogan: z.string(),
    phone: z.string().trim().min(1, labels("required")),
    address: z.string(),
    logoUrl: z.string(),
    currency: z.string().trim().length(3, labels("currencyRequired")),
    vatPercentage: z.number().min(0).max(100),
    requireTableUnlock: z.boolean(),
  });
  const form = useForm<SettingsValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", slogan: "", phone: "", address: "", logoUrl: "", currency: "BDT", vatPercentage: 0, requireTableUnlock: false },
  });
  const query = useQuery({
    queryKey: ["hotel-settings"],
    enabled: isHydrated && Boolean(accessToken) && user?.role === "OWNER",
    queryFn: async () => (await api.get<HotelSettings>("/hotels/me")).data,
  });
  useEffect(() => {
    if (!query.data) return;
    form.reset({
      name: query.data.name ?? "",
      slogan: query.data.slogan ?? "",
      phone: query.data.phone ?? "",
      address: query.data.address ?? "",
      logoUrl: query.data.logoUrl ?? "",
      currency: query.data.currency ?? "BDT",
      vatPercentage: Number(query.data.vatPercentage ?? 0),
      requireTableUnlock: Boolean(query.data.requireTableUnlock),
    });
  }, [query.data, form]);
  const save = useMutation({
    mutationFn: (values: SettingsValues) => api.patch("/hotels/me", values),
    onSuccess: () => {
      toast.success(labels("settingsSaved"));
      void queryClient.invalidateQueries({ queryKey: ["hotel-settings"] });
      void queryClient.invalidateQueries({ queryKey: ["hotel-profile"] });
    },
    onError: () => toast.error(labels("settingsSaveFailed")),
  });

  if (user?.role && user.role !== "OWNER") return <Alert variant="destructive"><AlertDescription>{labels("ownerOnly")}</AlertDescription></Alert>;

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div><h1 className="text-2xl font-semibold">{t("title")}</h1><p className="mt-1 text-sm text-muted-foreground">{t("description")}</p></div>
      {query.isError && <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">{labels("loadFailed")}</p>}
      <form className="space-y-5" onSubmit={form.handleSubmit((values) => save.mutate(values))}>
        <Card>
          <CardHeader><CardTitle>{labels("hotelProfile")}</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2"><Label htmlFor="settings-logo">{labels("logo")}</Label><Controller name="logoUrl" control={form.control} render={({ field }) => <ImageUpload id="settings-logo" value={field.value} onChange={field.onChange} onUploadingChange={setLogoUploading} disabled={save.isPending} />} /></div>
            <div className="grid gap-4 sm:grid-cols-2">
              <SettingsInput form={form} name="name" label={labels("name")} />
              <SettingsInput form={form} name="slogan" label={labels("slogan")} />
              <SettingsInput form={form} name="phone" label={labels("phone")} />
              <SettingsInput form={form} name="currency" label={labels("currency")} />
              <SettingsInput form={form} name="vatPercentage" label={labels("vatPercentage")} type="number" step="0.01" />
              <div className="space-y-2 sm:col-span-2"><Label htmlFor="settings-address">{labels("address")}</Label><textarea id="settings-address" rows={3} className="w-full rounded-lg border border-input bg-transparent px-3 py-2 text-sm dark:bg-input/30" {...form.register("address")} /></div>
            </div>
            <Button type="submit" disabled={save.isPending || query.isLoading || logoUploading}>{save.isPending ? shared("saving") : shared("save")}</Button>
          </CardContent>
        </Card>
        <Card className="border-primary/30 bg-primary/[0.03]">
          <CardHeader><CardTitle>{labels("tableUnlockTitle")}</CardTitle><CardDescription>{labels("tableUnlockDescription")}</CardDescription></CardHeader>
          <CardContent className="space-y-4">
            <label htmlFor="require-table-unlock" className="flex items-start gap-3 text-sm">
              <input id="require-table-unlock" type="checkbox" className="mt-0.5 size-4 accent-primary" {...form.register("requireTableUnlock")} />
              <span><span className="font-medium">{labels("requireTableUnlock")}</span><span className="mt-1 block text-muted-foreground">{labels("requireTableUnlockHelp")}</span></span>
            </label>
            {form.formState.errors.requireTableUnlock?.message && <p role="alert" className="text-xs text-destructive">{form.formState.errors.requireTableUnlock.message}</p>}
            <Button type="submit" variant="outline" disabled={save.isPending || logoUploading}>{save.isPending ? shared("saving") : shared("save")}</Button>
          </CardContent>
        </Card>
      </form>
    </div>
  );
}

function SettingsInput({
  form,
  name,
  label,
  type = "text",
  step,
}: {
  form: ReturnType<typeof useForm<SettingsValues>>;
  name: "name" | "slogan" | "phone" | "currency" | "vatPercentage";
  label: string;
  type?: string;
  step?: string;
}) {
  const id = `settings-${name}`;
  const error = form.getFieldState(name).error;
  return <div className="space-y-2"><Label htmlFor={id}>{label}</Label><Input id={id} type={type} step={step} {...form.register(name, { valueAsNumber: type === "number" })} />{error?.message && <p role="alert" className="text-xs text-destructive">{error.message}</p>}</div>;
}
