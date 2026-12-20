"use client";

import { useState } from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api, getApiErrorMessage } from "@/lib/api";
import { establishSession } from "@/lib/session";

export default function RegisterPage() {
  const t = useTranslations("auth");
  const router = useRouter();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const schema = z.object({
    hotelName: z.string().min(1, t("hotelNameRequired")),
    slogan: z.string(),
    hotelPhone: z.string().min(1, t("hotelPhoneRequired")),
    address: z.string(),
    ownerName: z.string().min(1, t("ownerNameRequired")),
    ownerPhone: z.string().min(1, t("ownerPhoneRequired")),
    email: z.union([z.email(t("invalidEmail")), z.literal("")]),
    password: z.string().min(6, t("passwordMinimum")),
  });
  type RegisterValues = z.infer<typeof schema>;
  const form = useForm<RegisterValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      hotelName: "", slogan: "", hotelPhone: "", address: "",
      ownerName: "", ownerPhone: "", email: "", password: "",
    },
  });
  const registerHotel = useMutation({
    mutationFn: async (values: RegisterValues) => {
      const response = await api.post<unknown>("/auth/register-hotel", values);
      await establishSession(response.data);
    },
    onSuccess: () => {
      toast.success(t("trialActivated"));
      router.replace("/dashboard");
    },
    onError: (error) => setSubmitError(getApiErrorMessage(error, t("registrationFailed"))),
  });
  const fields: Array<[keyof RegisterValues, string, string]> = [
    ["hotelName", "hotelName", "text"], ["slogan", "slogan", "text"],
    ["hotelPhone", "hotelPhone", "tel"], ["address", "address", "text"],
    ["ownerName", "ownerName", "text"], ["ownerPhone", "ownerPhone", "tel"],
    ["email", "email", "email"], ["password", "password", "password"],
  ];

  return (
    <Card className="w-full max-w-xl">
      <CardHeader>
        <CardTitle>{t("registerTitle")}</CardTitle>
        <CardDescription>{t("registerDescription")}</CardDescription>
      </CardHeader>
      <CardContent>
        <form
          className="space-y-4"
          noValidate
          onSubmit={(event) => {
            setSubmitError(null);
            void form.handleSubmit((values) => registerHotel.mutate(values))(event);
          }}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            {fields.map(([name, labelKey, type]) => (
              <div className="space-y-2" key={name}>
                <Label htmlFor={name}>{t(labelKey)}</Label>
                <Input
                  id={name}
                  type={type}
                  autoComplete={name === "password" ? "new-password" : undefined}
                  aria-invalid={Boolean(form.formState.errors[name])}
                  aria-describedby={form.formState.errors[name] ? `${name}-error` : undefined}
                  {...form.register(name)}
                />
                {form.formState.errors[name] && (
                  <p id={`${name}-error`} className="text-sm text-destructive">
                    {form.formState.errors[name]?.message}
                  </p>
                )}
              </div>
            ))}
          </div>
          {submitError && <p role="alert" className="text-sm text-destructive">{submitError}</p>}
          <Button className="w-full" type="submit" disabled={registerHotel.isPending}>
            {registerHotel.isPending ? t("loading") : t("createHotel")}
          </Button>
          <p className="text-center text-sm text-muted-foreground">
            {t("alreadyHaveAccount")}{" "}
            <Link href="/login" className="font-medium text-primary hover:underline">{t("login")}</Link>
          </p>
        </form>
      </CardContent>
    </Card>
  );
}
