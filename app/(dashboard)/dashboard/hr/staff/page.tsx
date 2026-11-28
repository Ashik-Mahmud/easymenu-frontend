"use client";

import { UpgradePlanModal, useUpgradeModalStore } from "@/components/guards/upgrade-plan-modal";
import { EmptyState } from "@/components/shared/empty-state";
import { FormDialog, type FormField } from "@/components/shared/form-dialog";
import { PaginationControls } from "@/components/shared/pagination-controls";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useDebounce } from "@/hooks/use-debounce";
import { api } from "@/lib/api";
import { useAuthStore } from "@/stores/auth.store";
import { normalizePaginatedResponse } from "@/types/pagination.types";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
    Lock, Mail, Pencil, Phone, Plus, Search, SearchX,
    Trash2,
    Users
} from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";
import { z } from "zod";

type StaffRole = "MANAGER" | "CHEF" | "WAITER";
interface StaffMember {
  id: string;
  name: string;
  phone: string;
  email?: string | null;
  role: StaffRole;
  baseSalary: number;
  isActive?: boolean;
}
interface StaffValues {
  name: string;
  phone: string;
  email: string;
  password: string;
  role: StaffRole;
  baseSalary: number;
}

export default function StaffPage() {
  const t = useTranslations("modules.staff");
  const labels = useTranslations("management");
  const shared = useTranslations("shared");
  const empty = useTranslations("emptyState");
  const roleLabels = useTranslations("userMenu.roles");
  const { isHydrated, accessToken, user, subscription } = useAuthStore();
  const queryClient = useQueryClient();
  const setUpgradeOpen = useUpgradeModalStore((state) => state.setOpen);
  const canManage = user?.role === "OWNER";
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<StaffMember | null>(null);
  const debouncedSearch = useDebounce(search);
  const query = useQuery({
    queryKey: ["hr-staff", page, limit, debouncedSearch],
    enabled: isHydrated && Boolean(accessToken) && canManage,
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const params: Record<string, string | number> = { page, limit };
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      const response = await api.get<unknown>("/hr/staff", { params });
      return normalizePaginatedResponse<StaffMember>(response.data, page, limit);
    },
  });
  const save = useMutation({
    mutationFn: ({ staff, values }: { staff: StaffMember | null; values: StaffValues }) => {
      const payload = { ...values, email: values.email.trim() || undefined, password: values.password || undefined };
      return staff ? api.patch(`/hr/staff/${staff.id}`, payload) : api.post("/hr/staff", payload);
    },
    onSuccess: () => {
      toast.success(editing ? labels("staffUpdated") : labels("staffCreated"));
      setDialogOpen(false);
      void queryClient.invalidateQueries({ queryKey: ["hr-staff"] });
      void queryClient.invalidateQueries({ queryKey: ["hr-staff-options"] });
    },
  });
  const remove = useMutation({
    mutationFn: (id: string) => api.delete(`/hr/staff/${id}`),
    onSuccess: () => {
      toast.success(labels("staffDeleted"));
      void queryClient.invalidateQueries({ queryKey: ["hr-staff"] });
      void queryClient.invalidateQueries({ queryKey: ["hr-staff-options"] });
    },
    onError: () => toast.error(labels("deleteFailed")),
  });
  const maxStaff = subscription?.plan?.maxStaff ?? subscription?.maxStaff;
  const isLimitReached = typeof maxStaff === "number" && (query.data?.meta.total ?? 0) >= maxStaff;
  const fields: FormField<StaffValues>[] = [
    { name: "name", label: labels("name") },
    { name: "phone", label: labels("phone"), type: "tel" },
    { name: "email", label: labels("email"), type: "email" },
    { name: "password", label: labels("password"), type: "password", placeholder: editing ? labels("passwordOptional") : "" },
    { name: "role", label: labels("role"), type: "select", options: (["MANAGER", "CHEF", "WAITER"] as const).map((value) => ({ value, label: roleLabels(value) })) },
    { name: "baseSalary", label: labels("baseSalary"), type: "number", step: "0.01" },
  ];

  const getInitials = (name: string) =>
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "ST";

  if (query?.isLoading) {
    return (
      <div className="flex h-full w-full items-center justify-center">
        <div className="flex flex-col items-center gap-2">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary/30 border-t-primary" />
          <p className="text-sm text-muted-foreground">{shared("loading")}</p>
        </div>
      </div>
    )
  }
  if (user?.role && !canManage) return <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">{labels("ownerOnly")}</p>;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><h1 className="text-2xl font-semibold">{t("title")}</h1><p className="mt-1 text-sm text-muted-foreground">{t("description")}</p></div>
        {canManage && <Button type="button" disabled={query.isPending} onClick={() => {
          if (isLimitReached) { setUpgradeOpen(true, labels("staffLimit")); return; }
          setEditing(null); setDialogOpen(true);
        }}><Plus />{labels("addStaff")}{isLimitReached && <Lock className="size-4" />}</Button>}
      </div>
      <div className="relative max-w-sm"><Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input className="pl-8" value={search} placeholder={shared("search")} onChange={(event) => { setSearch(event.target.value); setPage(1); }} /></div>
      {query.isError ? <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">{labels("loadFailed")}</p> : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {(query.data?.items ?? []).map((staff) => {
            const formattedSalary = new Intl.NumberFormat(undefined, {
              style: "currency",
              currency: "BDT",
              maximumFractionDigits: 0,
            }).format(staff.baseSalary);

            return <Card
              key={staff.id}
              className="group flex flex-col justify-between rounded-2xl border border-border/70 bg-card p-4 transition-colors duration-200 hover:border-foreground/20"
            >
              {/* Top: Avatar, Name, Role & Subtle Actions */}
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold tracking-wide text-foreground">
                    {getInitials(staff.name)}
                  </div>

                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-semibold tracking-tight text-foreground">
                      {staff.name}
                    </h3>
                    <span className="mt-0.5 inline-block text-xs font-medium text-muted-foreground">
                      {roleLabels(staff.role)}
                    </span>
                  </div>
                </div>

                {/* Clean Icon Actions */}
                <div className="flex shrink-0 items-center gap-0.5">
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="h-7 w-7 rounded-lg text-muted-foreground hover:text-foreground"
                    title={shared("edit")}
                    aria-label={shared("edit")}
                    onClick={() => {
                      setEditing(staff);
                      setDialogOpen(true);
                    }}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="h-7 w-7 rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                    title={shared("delete")}
                    aria-label={shared("delete")}
                    disabled={remove.isPending}
                    onClick={() => {
                      if (
                        window.confirm(
                          labels("deleteStaffConfirm", { name: staff.name })
                        )
                      ) {
                        remove.mutate(staff.id);
                      }
                    }}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>

              {/* Middle: Contact Info */}
              <div className="mt-4 space-y-1.5 text-xs text-muted-foreground">
                <div className="flex items-center gap-2">
                  <Phone className="h-3.5 w-3.5 shrink-0 opacity-70" />
                  <span className="truncate text-foreground/85">{staff.phone}</span>
                </div>

                {staff.email && (
                  <div className="flex items-center gap-2">
                    <Mail className="h-3.5 w-3.5 shrink-0 opacity-70" />
                    <span className="truncate">{staff.email}</span>
                  </div>
                )}
              </div>

              {/* Bottom: Minimal Salary Row */}
              <div className="mt-4 flex items-baseline justify-between border-t border-border/50 pt-3">
                <span className="text-xs text-muted-foreground">
                  {labels("baseSalary")}
                </span>
                <span className="text-sm font-semibold tabular-nums tracking-tight text-foreground">
                  {formattedSalary}
                </span>
              </div>
            </Card>
          }

          )}



          {!query.data?.items.length && <EmptyState className="sm:col-span-2 xl:col-span-3" icon={search.trim() ? SearchX : Users} title={search.trim() ? empty("noMatchesTitle") : labels("noStaff")} description={search.trim() ? empty("noMatchesDescription") : labels("noStaffDescription")} action={search.trim() ? { label: empty("clearFilters"), onClick: () => { setSearch(""); setPage(1); } } : canManage && !isLimitReached ? { label: labels("addStaff"), onClick: () => { setEditing(null); setDialogOpen(true); }, icon: Plus } : undefined} />}
        </div>
      )}
      {query.data && <PaginationControls meta={{ ...query.data.meta, page, limit }} onPageChange={setPage} onLimitChange={(value) => { setLimit(value); setPage(1); }} />}
      {canManage && <FormDialog<StaffValues>
        key={`${editing?.id ?? "new"}-${dialogOpen ? "open" : "closed"}`} open={dialogOpen} onOpenChange={setDialogOpen}
        title={editing ? labels("editStaff") : labels("addStaff")} submitLabel={editing ? shared("save") : labels("create")}
        schema={z.object({ name: z.string().trim().min(1, labels("required")), phone: z.string().trim().min(1, labels("required")), email: z.string(), password: z.string(), role: z.enum(["MANAGER", "CHEF", "WAITER"]), baseSalary: z.number().min(0) }).superRefine((values, ctx) => {
          if (!editing && values.password.length < 6) ctx.addIssue({ code: "custom", path: ["password"], message: labels("passwordMinimum") });
          if (editing && values.password.length > 0 && values.password.length < 6) ctx.addIssue({ code: "custom", path: ["password"], message: labels("passwordMinimum") });
        })}
        defaultValues={{ name: editing?.name ?? "", phone: editing?.phone ?? "", email: editing?.email ?? "", password: "", role: editing?.role ?? "WAITER", baseSalary: editing?.baseSalary ?? 0 }}
        fields={fields} onSubmit={(values) => save.mutateAsync({ staff: editing, values }).then(() => undefined)} onError={() => toast.error(labels("saveFailed"))}
      />}
      <UpgradePlanModal />
    </div>
  );
}
