"use client";

import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Banknote, Plus, SearchX } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { z } from "zod";
import { toast } from "sonner";
import { EmptyState } from "@/components/shared/empty-state";
import { PaginationControls } from "@/components/shared/pagination-controls";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { invalidateSmsBalance, useSmsBalance } from "@/hooks/use-sms-balance";
import { api } from "@/lib/api";
import { useAuthStore } from "@/stores/auth.store";
import { normalizePaginatedResponse } from "@/types/pagination.types";
import type { SmsStatus } from "@/types/sms.types";

interface StaffOption { id: string; name: string; baseSalary: number; phone?: string | null }
interface SalaryPayment {
  id: string;
  userId: string;
  user?: StaffOption;
  salaryMonth: string;
  amount: number;
  bonus: number;
  deduction: number;
  paidAt?: string;
}
interface SalaryValues { userId: string; salaryMonth: string; amount: number; bonus: number; deduction: number }

export default function SalariesPage() {
  const t = useTranslations("modules.salaries");
  const labels = useTranslations("management");
  const shared = useTranslations("shared");
  const empty = useTranslations("emptyState");
  const locale = useLocale();
  const { isHydrated, accessToken, user } = useAuthStore();
  const queryClient = useQueryClient();
  const smsBalance = useSmsBalance();
  const canManage = user?.role === "OWNER";
  const [userId, setUserId] = useState("ALL");
  const [salaryMonth, setSalaryMonth] = useState(new Date().toISOString().slice(0, 7));
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [sendSms, setSendSms] = useState(false);
  const staffQuery = useQuery({
    queryKey: ["hr-staff-options"],
    enabled: isHydrated && Boolean(accessToken) && canManage,
    queryFn: async () => {
      const response = await api.get<unknown>("/hr/staff", { params: { page: 1, limit: 100 } });
      return normalizePaginatedResponse<StaffOption>(response.data, 1, 100).items;
    },
  });
  const query = useQuery({
    queryKey: ["hr-salaries", page, limit, salaryMonth, userId],
    enabled: isHydrated && Boolean(accessToken) && canManage,
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const params: Record<string, string | number> = { page, limit, salaryMonth };
      if (userId !== "ALL") params.userId = userId;
      const response = await api.get<unknown>("/hr/salaries", { params });
      return normalizePaginatedResponse<SalaryPayment>(response.data, page, limit);
    },
  });
  const schema = z.object({
    userId: z.string().min(1, labels("required")),
    salaryMonth: z.string().min(1, labels("required")),
    amount: z.number().min(0),
    bonus: z.number().min(0),
    deduction: z.number().min(0),
  });
  const form = useForm<SalaryValues>({
    resolver: zodResolver(schema),
    defaultValues: { userId: "", salaryMonth: new Date().toISOString().slice(0, 7), amount: 0, bonus: 0, deduction: 0 },
  });
  const selectedUserId = useWatch({ control: form.control, name: "userId" });
  const selectedStaff = staffQuery.data?.find((staff) => staff.id === selectedUserId);
  const availableCredits = smsBalance.data?.smsCredits ?? 0;
  const create = useMutation({
    mutationFn: (values: SalaryValues) =>
      api.post<{ smsStatus?: SmsStatus }>("/hr/salaries", { ...values, sendSms }),
    onSuccess: (response) => {
      toast.success(labels("salaryRecorded"));
      if (sendSms) {
        void invalidateSmsBalance(queryClient);
        if (response.data.smsStatus) toast.info(labels(`smsStatus.${response.data.smsStatus}`));
      }
      setDialogOpen(false);
      void queryClient.invalidateQueries({ queryKey: ["hr-salaries"] });
      void queryClient.invalidateQueries({ queryKey: ["accounting-summary"] });
    },
    onError: () => toast.error(labels("saveFailed")),
  });
  const money = new Intl.NumberFormat(locale === "bn" ? "bn-BD" : "en-BD", { style: "currency", currency: "BDT", maximumFractionDigits: 0 });
  const hasFilters = userId !== "ALL" || Boolean(salaryMonth);

  if (user?.role && !canManage) return <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">{labels("ownerOnly")}</p>;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3"><div><h1 className="text-2xl font-semibold">{t("title")}</h1><p className="mt-1 text-sm text-muted-foreground">{t("description")}</p></div>{canManage && <Button type="button" onClick={() => { form.reset({ userId: staffQuery.data?.[0]?.id ?? "", salaryMonth: new Date().toISOString().slice(0, 7), amount: staffQuery.data?.[0]?.baseSalary ?? 0, bonus: 0, deduction: 0 }); setSendSms(false); setDialogOpen(true); }}><Plus />{labels("recordSalary")}</Button>}</div>
      <div className="grid gap-2 sm:grid-cols-2"><select aria-label={labels("staffMember")} className="h-9 rounded-lg border border-input bg-background px-2.5 text-sm" value={userId} onChange={(event) => { setUserId(event.target.value); setPage(1); }}><option value="ALL">{labels("allStaff")}</option>{(staffQuery.data ?? []).map((staff) => <option key={staff.id} value={staff.id}>{staff.name}</option>)}</select><Input aria-label={labels("salaryMonth")} type="month" value={salaryMonth} onChange={(event) => { setSalaryMonth(event.target.value); setPage(1); }} /></div>
      {(query.isError || staffQuery.isError) ? <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">{labels("loadFailed")}</p> : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {(query.data?.items ?? []).map((payment) => <Card key={payment.id}><CardHeader className="flex flex-row items-start justify-between gap-3"><div><CardTitle>{payment.user?.name ?? staffQuery.data?.find((staff) => staff.id === payment.userId)?.name ?? labels("staffMember")}</CardTitle><p className="mt-1 text-xs text-muted-foreground">{payment.salaryMonth}</p></div><Badge variant="outline">{labels("paid")}</Badge></CardHeader><CardContent className="space-y-2 text-sm"><p className="text-lg font-semibold">{money.format(payment.amount + payment.bonus - payment.deduction)}</p><p className="text-muted-foreground">{labels("salaryBreakdown", { amount: money.format(payment.amount), bonus: money.format(payment.bonus), deduction: money.format(payment.deduction) })}</p></CardContent></Card>)}
          {!query.data?.items.length && <EmptyState className="sm:col-span-2 xl:col-span-3" icon={hasFilters ? SearchX : Banknote} title={hasFilters ? empty("noMatchesTitle") : labels("noSalaries")} description={hasFilters ? empty("noMatchesDescription") : labels("noSalariesDescription")} action={hasFilters && salaryMonth !== "" ? { label: empty("clearFilters"), onClick: () => { setUserId("ALL"); setSalaryMonth(""); setPage(1); } } : undefined} />}
        </div>
      )}
      {query.data && <PaginationControls meta={{ ...query.data.meta, page, limit }} onPageChange={setPage} onLimitChange={(value) => { setLimit(value); setPage(1); }} />}
      {canManage && <Dialog open={dialogOpen} onOpenChange={(open) => { setDialogOpen(open); if (!open) { form.reset(); setSendSms(false); } }}><DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg"><DialogHeader><DialogTitle>{labels("recordSalary")}</DialogTitle><DialogDescription>{labels("salaryDescription")}</DialogDescription></DialogHeader><form className="space-y-4" onSubmit={form.handleSubmit((values) => create.mutate(values))}>
        <div className="space-y-2"><Label htmlFor="salary-user">{labels("staffMember")}</Label><select id="salary-user" className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm" {...form.register("userId", { onChange: (event) => {
          const selected = staffQuery.data?.find((staff) => staff.id === event.target.value);
          if (selected) form.setValue("amount", selected.baseSalary, { shouldValidate: true });
        } })}><option value="">{labels("selectStaff")}</option>{(staffQuery.data ?? []).map((staff) => <option key={staff.id} value={staff.id}>{staff.name}</option>)}</select>{form.formState.errors.userId?.message && <p role="alert" className="text-xs text-destructive">{form.formState.errors.userId.message}</p>}</div>
        <SalaryInput form={form} name="salaryMonth" label={labels("salaryMonth")} type="month" />
        <SalaryInput form={form} name="amount" label={labels("baseSalary")} type="number" step="0.01" />
        <SalaryInput form={form} name="bonus" label={labels("bonus")} type="number" step="0.01" />
        <SalaryInput form={form} name="deduction" label={labels("deduction")} type="number" step="0.01" />
        <div className="rounded-lg border p-3">
          <label className="flex items-start gap-2 text-sm">
            <input
              type="checkbox"
              className="mt-0.5 size-4 accent-primary"
              checked={sendSms}
              onChange={(event) => setSendSms(event.target.checked)}
              disabled={!selectedStaff?.phone?.trim() || availableCredits < 1}
            />
            <span className="min-w-0 flex-1">
              <span className="block font-medium">{labels("sendSalarySms")}</span>
              <span className="mt-1 block text-xs text-muted-foreground">
                {labels("smsCreditsRemaining", { count: availableCredits })}
              </span>
              {!selectedStaff?.phone?.trim() && (
                <span className="mt-1 block text-xs text-amber-700 dark:text-amber-300">{labels("smsNoPhone")}</span>
              )}
              {selectedStaff?.phone?.trim() && availableCredits < 1 && (
                <span className="mt-1 block text-xs text-amber-700 dark:text-amber-300">{labels("smsInsufficientCredits")}</span>
              )}
            </span>
          </label>
        </div>
        <DialogFooter><Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>{shared("cancel")}</Button><Button type="submit" disabled={create.isPending}>{create.isPending ? shared("saving") : labels("saveSalary")}</Button></DialogFooter>
      </form></DialogContent></Dialog>}
    </div>
  );
}

function SalaryInput({ form, name, label, type, step }: { form: ReturnType<typeof useForm<SalaryValues>>; name: "salaryMonth" | "amount" | "bonus" | "deduction"; label: string; type: string; step?: string }) {
  const id = `salary-${name}`;
  const error = form.getFieldState(name).error;
  return <div className="space-y-2"><Label htmlFor={id}>{label}</Label><Input id={id} type={type} step={step} {...form.register(name, { valueAsNumber: type === "number" })} />{error?.message && <p role="alert" className="text-xs text-destructive">{error.message}</p>}</div>;
}
