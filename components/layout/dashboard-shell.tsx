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
      <div className="flex h-dvh overflow-hidden">
        <div className="hidden h-full min-h-0 shrink-0 md:block">
          <DashboardSidebar
            compact={compact}
            showCollapseButton
            onToggleCompact={() => setCompact((value) => !value)}
          />
        </div>
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          <DashboardHeader />
          <main className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-5 pb-24 sm:px-6 md:pb-6">
            {children}
          </main>
        </div>
        <MobileBottomNav />
      </div>
    </RouteGuard>
  );
}
