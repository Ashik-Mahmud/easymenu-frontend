"use client";

import { EmptyState } from "@/components/shared/empty-state";
import { FormDialog, type FormField } from "@/components/shared/form-dialog";
import { PaginationControls } from "@/components/shared/pagination-controls";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";
import { useAuthStore } from "@/stores/auth.store";
import { normalizePaginatedResponse } from "@/types/pagination.types";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarCheck, Plus, SearchX } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";
import { z } from "zod";

type AttendanceStatus = "PRESENT" | "ABSENT" | "LATE" | "LEAVE";
interface StaffOption { id: string; name: string; role?: string }
interface Attendance {
  id: string;
  userId: string;
  user?: StaffOption;
  date: string;
  status: AttendanceStatus;
  checkIn?: string | null;
  checkOut?: string | null;
}
interface AttendanceValues { userId: string; date: string; status: AttendanceStatus; checkIn: string; checkOut: string }

export default function AttendancePage() {
  const t = useTranslations("modules.attendance");
  const labels = useTranslations("management");
  const empty = useTranslations("emptyState");
  const locale = useLocale();
  const { isHydrated, accessToken, user } = useAuthStore();
  const queryClient = useQueryClient();
  const canManage = user?.role === "OWNER" || user?.role === "MANAGER";
  const [userId, setUserId] = useState("ALL");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [dialogOpen, setDialogOpen] = useState(false);
  const staffQuery = useQuery({
    queryKey: ["hr-staff-options"],
    enabled: isHydrated && Boolean(accessToken) && canManage,
    queryFn: async () => {
      const response = await api.get<unknown>("/hr/staff", { params: { page: 1, limit: 100 } });
      return normalizePaginatedResponse<StaffOption>(response.data, 1, 100).items;
    },
  });
  const query = useQuery({
    queryKey: ["hr-attendance", page, limit, userId, startDate, endDate],
    enabled: isHydrated && Boolean(accessToken) && canManage,
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const params: Record<string, string | number> = { page, limit };
      if (userId !== "ALL") params.userId = userId;
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;
      const response = await api.get<unknown>("/hr/attendance", { params });
      return normalizePaginatedResponse<Attendance>(response.data, page, limit);
    },
  });
  const create = useMutation({
    mutationFn: (values: AttendanceValues) => api.post("/hr/attendance", { ...values, checkIn: values.checkIn || undefined, checkOut: values.checkOut || undefined }),
    onSuccess: () => { toast.success(labels("attendanceMarked")); setDialogOpen(false); void queryClient.invalidateQueries({ queryKey: ["hr-attendance"] }); },
  });
  const fields: FormField<AttendanceValues>[] = [
    { name: "userId", label: labels("staffMember"), type: "select", options: (staffQuery.data ?? []).map((staff) => ({ value: staff.id, label: staff.name })) },
    { name: "date", label: labels("date"), type: "date" },
    { name: "status", label: labels("status"), type: "select", options: (["PRESENT", "ABSENT", "LATE", "LEAVE"] as const).map((value) => ({ value, label: labels(`attendanceStatus.${value}`) })) },
    { name: "checkIn", label: labels("checkIn"), type: "datetime" },
    { name: "checkOut", label: labels("checkOut"), type: "datetime" },
  ];
  const hasFilters = userId !== "ALL" || Boolean(startDate || endDate);

  if (user?.role && !canManage) return <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">{labels("ownerManagerOnly")}</p>;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3"><div><h1 className="text-2xl font-semibold">{t("title")}</h1><p className="mt-1 text-sm text-muted-foreground">{t("description")}</p></div>{canManage && <Button type="button" onClick={() => setDialogOpen(true)}><Plus />{labels("markAttendance")}</Button>}</div>
      <div className="grid gap-2 sm:grid-cols-3">
        <select aria-label={labels("staffMember")} className="h-9 rounded-lg border border-input bg-background px-2.5 text-sm" value={userId} onChange={(event) => { setUserId(event.target.value); setPage(1); }}><option value="ALL">{labels("allStaff")}</option>{(staffQuery.data ?? []).map((staff) => <option key={staff.id} value={staff.id}>{staff.name}</option>)}</select>
        <Input aria-label={labels("startDate")} type="date" value={startDate} onChange={(event) => { setStartDate(event.target.value); setPage(1); }} />
        <Input aria-label={labels("endDate")} type="date" value={endDate} onChange={(event) => { setEndDate(event.target.value); setPage(1); }} />
      </div>
      {(query.isError || staffQuery.isError) ? <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">{labels("loadFailed")}</p> : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {(query.data?.items ?? []).map((entry) => <Card key={entry.id}>

            <CardHeader className="flex flex-row items-start justify-between gap-3">
              <div>
                <CardTitle>{entry.user?.name ?? staffQuery.data?.find((staff) => staff.id === entry.userId)?.name ?? labels("staffMember")}</CardTitle>
                <p className="mt-1 text-xs text-muted-foreground">{new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(new Date(entry.date))}</p></div><Badge variant={entry.status === "PRESENT" ? "default" : "secondary"}>{labels(`attendanceStatus.${entry.status}`)}</Badge>
            </CardHeader>

            <CardContent className="flex gap-4 text-sm text-muted-foreground">
              <span>{labels("checkIn")}: {new Intl.DateTimeFormat(locale, { timeStyle: "short" }).format(new Date(entry?.checkIn as any)) ?? labels("notRecorded")}</span>
              <span>{labels("checkOut")}: {new Intl.DateTimeFormat(locale, { timeStyle: "short" }).format(new Date(entry?.checkOut as any)) ?? labels("notRecorded")}</span>
            </CardContent>

          </Card>)}



          {!query.data?.items.length && <EmptyState className="sm:col-span-2 xl:col-span-3" icon={hasFilters ? SearchX : CalendarCheck} title={hasFilters ? empty("noMatchesTitle") : labels("noAttendance")} description={hasFilters ? empty("noMatchesDescription") : labels("noAttendanceDescription")} action={hasFilters ? { label: empty("clearFilters"), onClick: () => { setUserId("ALL"); setStartDate(""); setEndDate(""); setPage(1); } } : undefined} />}


        </div>
      )}
      {query.data && <PaginationControls meta={{ ...query.data.meta, page, limit }} onPageChange={setPage} onLimitChange={(value) => { setLimit(value); setPage(1); }} />}
      {canManage && <FormDialog<AttendanceValues> key={dialogOpen ? "open" : "closed"} open={dialogOpen} onOpenChange={setDialogOpen} title={labels("markAttendance")} submitLabel={labels("saveAttendance")} schema={z.object({ userId: z.string().min(1, labels("required")), date: z.string().min(1, labels("required")), status: z.enum(["PRESENT", "ABSENT", "LATE", "LEAVE"]), checkIn: z.string(), checkOut: z.string() })} defaultValues={{ userId: staffQuery.data?.[0]?.id ?? "", date: new Date().toISOString().slice(0, 10), status: "PRESENT", checkIn: "", checkOut: "" }} fields={fields} onSubmit={(values) => create.mutateAsync(values).then(() => undefined)} onError={() => toast.error(labels("saveFailed"))} />}
    </div>
  );
}
