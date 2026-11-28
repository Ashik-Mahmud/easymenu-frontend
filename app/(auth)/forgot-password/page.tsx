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
import { api } from "@/lib/api";

export default function ForgotPasswordPage() {
  const t = useTranslations("auth");
  const router = useRouter();
  const [step, setStep] = useState<1 | 2>(1);
  const schema = z.object({
    phone: z.string().min(1, t("phoneRequired")),
    otp: z.string().regex(/^[0-9০-৯]{6}$/, t("otpInvalid")),
    newPassword: z.string().min(6, t("passwordMinimum")),
    confirmPassword: z.string().min(1, t("confirmPasswordRequired")),
  }).refine((value) => value.newPassword === value.confirmPassword, {
    message: t("passwordMismatch"),
    path: ["confirmPassword"],
  });
  type ResetValues = z.infer<typeof schema>;
  const form = useForm<ResetValues>({
    resolver: zodResolver(schema),
    defaultValues: { phone: "", otp: "", newPassword: "", confirmPassword: "" },
  });
  const requestOtp = useMutation({
    mutationFn: async (phone: string) => api.post("/auth/forgot-password", { phone }),
    onSuccess: () => {
      toast.success(t("otpSent"));
      setStep(2);
    },
    onError: () => toast.error(t("otpRequestFailed")),
  });
  const resetPassword = useMutation({
    mutationFn: async ({ phone, otp, newPassword }: ResetValues) => {
      const normalizedOtp = otp.replace(/[০-৯]/g, (digit) =>
        String("০১২৩৪৫৬৭৮৯".indexOf(digit)),
      );
      return api.post("/auth/reset-password", { phone, otp: normalizedOtp, newPassword });
    },
    onSuccess: () => {
      toast.success(t("passwordReset"));
      router.replace("/login");
    },
    onError: () => toast.error(t("passwordResetFailed")),
  });

  async function submit() {
    if (step === 1) {
      const valid = await form.trigger("phone");
      if (valid) requestOtp.mutate(form.getValues("phone"));
      return;
    }
    form.handleSubmit((values) => resetPassword.mutate(values))();
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle>{t("forgotPassword")}</CardTitle>
        <CardDescription>{step === 1 ? t("enterPhoneForOtp") : t("enterOtpAndNewPassword")}</CardDescription>
      </CardHeader>
      <CardContent>
        <form className="space-y-4" onSubmit={(event) => { event.preventDefault(); void submit(); }}>
          <div className="space-y-2">
            <Label htmlFor="phone">{t("phone")}</Label>
            <Input id="phone" type="tel" autoComplete="tel" {...form.register("phone")} disabled={step === 2} />
            {form.formState.errors.phone && <p className="text-sm text-destructive">{form.formState.errors.phone.message}</p>}
          </div>
          {step === 2 && (
            <>
              {([
                ["otp", t("otp"), "text"],
                ["newPassword", t("newPassword"), "password"],
                ["confirmPassword", t("confirmPassword"), "password"],
              ] as const).map(([field, label, type]) => (
                <div className="space-y-2" key={field}>
                  <Label htmlFor={field}>{label}</Label>
                  <Input id={field} type={type} inputMode={field === "otp" ? "numeric" : undefined} {...form.register(field)} />
                  {form.formState.errors[field] && <p className="text-sm text-destructive">{form.formState.errors[field]?.message}</p>}
                </div>
              ))}
            </>
          )}
          <Button className="w-full" type="submit" disabled={requestOtp.isPending || resetPassword.isPending}>
            {requestOtp.isPending || resetPassword.isPending ? t("loading") : step === 1 ? t("sendOtp") : t("resetPassword")}
          </Button>
          <p className="text-center text-sm">
            <Link href="/login" className="text-primary hover:underline">{t("backToLogin")}</Link>
          </p>
        </form>
      </CardContent>
    </Card>
  );
}
