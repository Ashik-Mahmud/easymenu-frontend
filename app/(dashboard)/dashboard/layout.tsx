import type { ReactNode } from "react";
import { RealtimeDashboardMount } from "@/components/layout/realtime-dashboard-mount";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { LiveQuickView } from "@/components/layout/live-quick-view";

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <RealtimeDashboardMount />
      <DashboardShell>
        {children}
        <LiveQuickView />
      </DashboardShell>
    </>
  );
}
