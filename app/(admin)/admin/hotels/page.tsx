"use client";

import { EmptyState } from "@/components/shared/empty-state";
import { FormDialog, type FormField } from "@/components/shared/form-dialog";
import { PaginationControls } from "@/components/shared/pagination-controls";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useDebounce } from "@/hooks/use-debounce";
import { invalidateSmsBalance } from "@/hooks/use-sms-balance";
import { api } from "@/lib/api";
import { useAuthStore } from "@/stores/auth.store";
import type { SubscriptionStatus } from "@/types/auth.types";
import { normalizePaginatedResponse } from "@/types/pagination.types";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BadgeDollarSign, Building2, LockKeyhole, Plus, Search, SearchX } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";
import { z } from "zod";

interface Plan { id: string; name: string; monthlyPrice?: number; yearlyPrice?: number }
interface Hotel {
  id: string;
  name: string;
  phone?: string | null;
  smsCredits?: number;
  isActive: boolean;
  subscription?: { status?: SubscriptionStatus; endDate?: string; plan?: Plan | null } | null;
  plan?: Plan | null;
}
interface RenewValues { hotelId: string; planId: string; billingCycle: "MONTHLY" | "YEARLY"; paymentMethod: string; transactionId: string }
type SmsCreditType = "ADMIN_TOPUP" | "ADJUSTMENT";

export default function HotelsManagementPage() {
  const t = useTranslations("modules.hotels");
  const labels = useTranslations("management");
  const shared = useTranslations("shared");
  const empty = useTranslations("emptyState");
  const statusLabels = useTranslations("subscriptionPage.status");
  const locale = useLocale();
  const { isHydrated, accessToken } = useAuthStore();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [selectedHotel, setSelectedHotel] = useState<Hotel | null>(null);
  const [renewOpen, setRenewOpen] = useState(false);
  const [smsCreditsOpen, setSmsCreditsOpen] = useState(false);
  const [smsCreditType, setSmsCreditType] = useState<SmsCreditType>("ADMIN_TOPUP");
  const [smsCreditAmount, setSmsCreditAmount] = useState("");
  const [smsCreditPrice, setSmsCreditPrice] = useState("");
  const [smsCreditNote, setSmsCreditNote] = useState("");
  const debouncedSearch = useDebounce(search);
  const query = useQuery({
    queryKey: ["admin-hotels", page, limit, debouncedSearch],
    enabled: isHydrated && Boolean(accessToken),
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const params: Record<string, string | number> = { page, limit };
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      const response = await api.get<unknown>("/hotels", { params });
      return normalizePaginatedResponse<Hotel>(response.data, page, limit);
    },
  });
  const plansQuery = useQuery({
    queryKey: ["admin-renewal-plans"],
    enabled: isHydrated && Boolean(accessToken),
    queryFn: async () => {
      const response = await api.get<unknown>("/subscriptions/plans", { params: { page: 1, limit: 100 } });
      return normalizePaginatedResponse<Plan>(response.data, 1, 100).items;
    },
  });
  const statusMutation = useMutation({
    mutationFn: (hotel: Hotel) => api.patch(`/hotels/${hotel.id}/status`, { isActive: !hotel.isActive }),
    onSuccess: () => { toast.success(labels("hotelStatusUpdated")); void queryClient.invalidateQueries({ queryKey: ["admin-hotels"] }); },
    onError: () => toast.error(labels("hotelStatusUpdateFailed")),
  });
  const renew = useMutation({
    mutationFn: (values: RenewValues) => api.post("/subscriptions/renew", { ...values, transactionId: values.transactionId.trim() || undefined }),
    onSuccess: () => { toast.success(labels("subscriptionRenewed")); setRenewOpen(false); setSelectedHotel(null); void queryClient.invalidateQueries({ queryKey: ["admin-hotels"] }); void invalidateSmsBalance(queryClient); },
  });
  const manageSmsCredits = useMutation({
    mutationFn: async () => {
      if (!selectedHotel) throw new Error("No hotel selected");
      const amount = Number(smsCreditAmount);
      if (!Number.isInteger(amount) || amount === 0) throw new Error("Invalid SMS credit amount");
      const pricePaid = smsCreditPrice.trim() ? Number(smsCreditPrice) : undefined;
      if (pricePaid !== undefined && (!Number.isFinite(pricePaid) || pricePaid < 0)) throw new Error("Invalid SMS credit price");
      return api.post(`/admin/sms/hotels/${selectedHotel.id}/credits`, {
        type: smsCreditType,
        amount,
        ...(smsCreditType === "ADMIN_TOPUP" && pricePaid !== undefined ? { pricePaid } : {}),
        ...(smsCreditNote.trim() ? { note: smsCreditNote.trim() } : {}),
      });
    },
    onSuccess: () => {
      toast.success(labels("smsCreditsUpdated"));
      setSmsCreditsOpen(false);
      setSelectedHotel(null);
      setSmsCreditAmount("");
      setSmsCreditPrice("");
      setSmsCreditNote("");
      void queryClient.invalidateQueries({ queryKey: ["admin-hotels"] });
    },
    onError: () => toast.error(labels("smsCreditsUpdateFailed")),
  });
  const fields: FormField<RenewValues>[] = [
    { name: "hotelId", label: labels("hotel"), type: "select", options: selectedHotel ? [{ value: selectedHotel.id, label: selectedHotel.name }] : [] },
    { name: "planId", label: labels("plan"), type: "select", options: (plansQuery.data ?? []).map((plan) => ({ value: plan.id, label: plan.name })) },
    { name: "billingCycle", label: labels("billingCycle"), type: "select", options: [{ value: "MONTHLY", label: labels("monthly") }, { value: "YEARLY", label: labels("yearly") }] },
   // { name: "amount", label: labels("amount"), type: "number", step: "0.01" },
    { name: "paymentMethod", label: labels("paymentMethod"), type: "select", options: ["CASH", "BKASH", "NAGAD", "CARD"].map((value) => ({ value, label: labels(`paymentMethods.${value}`) })) },
    { name: "transactionId", label: labels("transactionId") },
  ];
  return (
    <div className="space-y-5">
      <div><h1 className="text-2xl font-semibold">{t("title")}</h1><p className="mt-1 text-sm text-muted-foreground">{t("description")}</p></div>
      <div className="relative max-w-sm"><Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input className="pl-8" value={search} placeholder={shared("search")} onChange={(event) => { setSearch(event.target.value); setPage(1); }} /></div>
      {(query.isError || plansQuery.isError) ? <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">{labels("loadFailed")}</p> : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {(query.data?.items ?? []).map((hotel) => {
            const plan = hotel.subscription?.plan ?? hotel.plan;
            const status: SubscriptionStatus = hotel.subscription?.status ?? "EXPIRED";
            return <Card key={hotel.id}><CardHeader className="flex flex-row items-start justify-between gap-3"><div className="min-w-0"><CardTitle className="truncate">{hotel.name}</CardTitle><p className="mt-1 text-sm text-muted-foreground">{hotel.phone ?? labels("notRecorded")}</p></div><Badge variant={hotel.isActive ? "default" : "secondary"}>{hotel.isActive ? labels("active") : labels("inactive")}</Badge></CardHeader>
              <CardContent className="space-y-3"><div className="flex flex-wrap gap-2"><Badge variant="outline">{plan?.name ?? labels("noPlan")}</Badge><Badge variant={status === "ACTIVE" || status === "TRIALING" ? "secondary" : "destructive"}>{statusLabels(status)}</Badge><Badge variant="outline">{labels("smsCredits")}: <span className="ml-1 tabular-nums">{hotel.smsCredits ?? 0}</span></Badge></div><p className="text-xs text-muted-foreground">{labels("subscriptionEnds")}: {hotel.subscription?.endDate ? new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(new Date(hotel.subscription.endDate)) : labels("notRecorded")}</p>
                <div className="flex flex-wrap gap-2 border-t pt-3"><Button type="button" size="sm" variant="outline" disabled={statusMutation.isPending} onClick={() => statusMutation.mutate(hotel)}><LockKeyhole />{hotel.isActive ? labels("deactivate") : labels("activate")}</Button><Button type="button" size="sm" variant="outline" onClick={() => { setSelectedHotel(hotel); setSmsCreditType("ADMIN_TOPUP"); setSmsCreditAmount(""); setSmsCreditPrice(""); setSmsCreditNote(""); setSmsCreditsOpen(true); }}><BadgeDollarSign />{labels("manageSmsCredits")}</Button><Button type="button" size="sm" onClick={() => { setSelectedHotel(hotel); setRenewOpen(true); }}><Plus />{labels("renewSubscription")}</Button></div>
              </CardContent>
            </Card>;
          })}
          {!query.data?.items.length && <EmptyState className="sm:col-span-2 xl:col-span-3" icon={search.trim() ? SearchX : Building2} title={search.trim() ? empty("noMatchesTitle") : labels("noHotels")} description={search.trim() ? empty("noMatchesDescription") : labels("noHotelsDescription")} action={search.trim() ? { label: empty("clearFilters"), onClick: () => { setSearch(""); setPage(1); } } : undefined} />}
        </div>
      )}
      {query.data && <PaginationControls meta={{ ...query.data.meta, page, limit }} onPageChange={setPage} onLimitChange={(value) => { setLimit(value); setPage(1); }} />}

      <FormDialog<RenewValues> key={`${selectedHotel?.id ?? "none"}-${renewOpen ? "open" : "closed"}`} open={renewOpen} onOpenChange={setRenewOpen} title={labels("renewSubscription")} description={selectedHotel?.name} submitLabel={labels("confirmRenewal")} schema={z.object({ hotelId: z.string().min(1, labels("required")), planId: z.string().min(1, labels("required")), billingCycle: z.enum(["MONTHLY", "YEARLY"]), paymentMethod: z.string().min(1, labels("required")), transactionId: z.string() })} defaultValues={{ hotelId: selectedHotel?.id ?? "", planId: plansQuery.data?.[0]?.id ?? "", billingCycle: "MONTHLY", paymentMethod: "CASH", transactionId: "" }} fields={fields} onSubmit={(values) => renew.mutateAsync(values).then(() => undefined)} onError={() => toast.error(labels("subscriptionRenewFailed"))} />

      <Dialog open={smsCreditsOpen} onOpenChange={setSmsCreditsOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{labels("manageSmsCredits")}</DialogTitle>
            <DialogDescription>{selectedHotel?.name} · {labels("smsCredits")}: {selectedHotel?.smsCredits ?? 0}</DialogDescription>
          </DialogHeader>
          <form className="space-y-4" onSubmit={(event) => { event.preventDefault(); manageSmsCredits.mutate(); }}>
            <div className="space-y-2">
              <Label htmlFor="sms-credit-type">{labels("smsCreditType")}</Label>
              <select id="sms-credit-type" className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm" value={smsCreditType} onChange={(event) => setSmsCreditType(event.target.value as SmsCreditType)}>
                <option value="ADMIN_TOPUP">{labels("smsCreditTopup")}</option>
                <option value="ADJUSTMENT">{labels("smsCreditAdjustment")}</option>
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="sms-credit-amount">{labels("smsCreditAmount")}</Label>
              <Input id="sms-credit-amount" type="number" step="1" required value={smsCreditAmount} onChange={(event) => setSmsCreditAmount(event.target.value)} />
              <p className="text-xs text-muted-foreground">{labels("smsCreditAmountHelp")}</p>
            </div>
            {smsCreditType === "ADMIN_TOPUP" && <div className="space-y-2">
              <Label htmlFor="sms-credit-price">{labels("smsCreditPricePaid")}</Label>
              <Input id="sms-credit-price" type="number" min="0" step="0.01" value={smsCreditPrice} onChange={(event) => setSmsCreditPrice(event.target.value)} />
            </div>}
            <div className="space-y-2">
              <Label htmlFor="sms-credit-note">{labels("smsCreditNote")}</Label>
              <Input id="sms-credit-note" value={smsCreditNote} onChange={(event) => setSmsCreditNote(event.target.value)} />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setSmsCreditsOpen(false)}>{shared("cancel")}</Button>
              <Button type="submit" disabled={manageSmsCredits.isPending || !smsCreditAmount || !Number.isInteger(Number(smsCreditAmount)) || Number(smsCreditAmount) === 0}>{manageSmsCredits.isPending ? shared("saving") : labels("manageSmsCredits")}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
