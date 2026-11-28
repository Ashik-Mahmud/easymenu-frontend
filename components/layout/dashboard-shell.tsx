"use client";

import { useState, type ReactNode } from "react";
import { RouteGuard } from "@/components/guards/route-guard";
import { DashboardHeader } from "@/components/layout/dashboard-header";
import { DashboardSidebar } from "@/components/layout/dashboard-sidebar";
import { MobileBottomNav } from "@/components/layout/mobile-bottom-nav";
import { useAuthSync } from "@/hooks/use-auth-sync";

export function DashboardShell({ children }: { children: ReactNode }) {
  useAuthSync();
  const [compact, setCompact] = useState(false);

  return (
    <RouteGuard>
      <div className="flex min-h-screen">
        <div className="hidden shrink-0 md:block">
          <DashboardSidebar
            compact={compact}
            showCollapseButton
            onToggleCompact={() => setCompact((value) => !value)}
          />
        </div>
        <div className="flex min-w-0 flex-1 flex-col">
          <DashboardHeader />
          <main className="flex-1 px-4 py-5 pb-24 sm:px-6 md:pb-6">{children}</main>
        </div>
        <MobileBottomNav />
      </div>
    </RouteGuard>
  );
}
