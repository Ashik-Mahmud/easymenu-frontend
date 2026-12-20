"use client";

import { useState } from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api, getApiErrorMessage } from "@/lib/api";
import { establishSession, getRoleHome } from "@/lib/session";

export default function LoginPage() {
  const t = useTranslations("auth");
  const router = useRouter();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const schema = z.object({
    phone: z.string().min(1, t("phoneRequired")),
    password: z.string().min(1, t("passwordRequired")),
  });
  type LoginValues = z.infer<typeof schema>;
  const form = useForm<LoginValues>({
    resolver: zodResolver(schema),
    defaultValues: { phone: "", password: "" },
  });
  const login = useMutation({
    mutationFn: async (values: LoginValues) => {
      const response = await api.post<unknown>("/auth/login", values);
      return establishSession(response.data);
    },
    onSuccess: (user) => router.replace(getRoleHome(user.role)),
    onError: (error) => setSubmitError(getApiErrorMessage(error, t("loginFailed"))),
  });

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle>{t("loginTitle")}</CardTitle>
        <CardDescription>{t("loginDescription")}</CardDescription>
      </CardHeader>
      <CardContent>
        <form
          className="space-y-4"
          noValidate
          onSubmit={(event) => {
            setSubmitError(null);
            void form.handleSubmit((values) => login.mutate(values))(event);
          }}
        >
          <div className="space-y-2">
            <Label htmlFor="phone">{t("phone")}</Label>
            <Input
              id="phone"
              type="tel"
              autoComplete="tel"
              aria-invalid={Boolean(form.formState.errors.phone)}
              aria-describedby={form.formState.errors.phone ? "phone-error" : undefined}
              {...form.register("phone")}
            />
            {form.formState.errors.phone && (
              <p id="phone-error" className="text-sm text-destructive">
                {form.formState.errors.phone.message}
              </p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">{t("password")}</Label>
            <Input
              id="password"
              type="password"
              autoComplete="current-password"
              aria-invalid={Boolean(form.formState.errors.password)}
              aria-describedby={form.formState.errors.password ? "password-error" : undefined}
              {...form.register("password")}
            />
            {form.formState.errors.password && (
              <p id="password-error" className="text-sm text-destructive">
                {form.formState.errors.password.message}
              </p>
            )}
          </div>
          {submitError && <p role="alert" className="text-sm text-destructive">{submitError}</p>}
          <div className="flex justify-end">
            <Link href="/forgot-password" className="text-sm text-primary hover:underline">{t("forgotPassword")}</Link>
          </div>
          <Button className="w-full" type="submit" disabled={login.isPending}>
            {login.isPending ? t("loading") : t("login")}
          </Button>
          <p className="text-center text-sm text-muted-foreground">
            {t("noAccount")}{" "}
            <Link href="/register" className="font-medium text-primary hover:underline">{t("startTrial")}</Link>
          </p>
        </form>
      </CardContent>
    </Card>
  );
}
