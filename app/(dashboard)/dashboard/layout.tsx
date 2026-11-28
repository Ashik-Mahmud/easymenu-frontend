import type { ReactNode } from "react";
import { RealtimeDashboardMount } from "@/components/layout/realtime-dashboard-mount";
import { DashboardShell } from "@/components/layout/dashboard-shell";

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <RealtimeDashboardMount />
      <DashboardShell>{children}</DashboardShell>
    </>
  );
}
