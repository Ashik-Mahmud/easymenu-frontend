"use client";

import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { io, type Socket } from "socket.io-client";
import { toast } from "sonner";
import { useAuthStore } from "@/stores/auth.store";
import { playDashboardChime } from "@/lib/sound";

export function useRealtimeDashboard() {
  const accessToken = useAuthStore((state) => state.accessToken);
  const isHydrated = useAuthStore((state) => state.isHydrated);
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!isHydrated || !accessToken) return;

    const socketUrl = process.env.NEXT_PUBLIC_SOCKET_URL;
    if (!socketUrl) return;

    const socket: Socket = io(`${socketUrl}/realtime`, {
      auth: { token: accessToken },
      transports: ["websocket"],
    });

    socket.on("order:created", (order: { invoiceNumber?: string; table?: { name?: string }; tableName?: string }) => {
      playDashboardChime();
      const tableName = order.table?.name ?? order.tableName;
      toast.success(
        `New Order #${order.invoiceNumber ?? "—"}${tableName ? ` from ${tableName}` : ""}`,
      );
      void queryClient.invalidateQueries({ queryKey: ["orders"] });
      void queryClient.invalidateQueries({ queryKey: ["tables"] });
      void queryClient.invalidateQueries({ queryKey: ["dashboard", "overview"] });
      void queryClient.invalidateQueries({ queryKey: ["dashboard-overview"] });
    });
    socket.on("order:updated", () => {
      void queryClient.invalidateQueries({ queryKey: ["orders"] });
      void queryClient.invalidateQueries({ queryKey: ["tables"] });
      void queryClient.invalidateQueries({ queryKey: ["dashboard", "overview"] });
      void queryClient.invalidateQueries({ queryKey: ["dashboard-overview"] });
    });
    socket.on("service-request:created", (request: { table?: { name?: string }; tableName?: string; type?: string }) => {
      playDashboardChime();
      const tableName = request.table?.name ?? request.tableName ?? "Table";
      const requestLabel =
        request.type === "REQUEST_BILL"
          ? "requested bill"
          : request.type === "CALL_WAITER"
            ? "called waiter"
            : "made a service request";
      toast.success(`${tableName} ${requestLabel}`);
      void queryClient.invalidateQueries({ queryKey: ["service-requests"] });
    });
    socket.on("service-request:resolved", () => {
      void queryClient.invalidateQueries({ queryKey: ["service-requests"] });
    });
    socket.on("table:updated", () => {
      void queryClient.invalidateQueries({ queryKey: ["tables"] });
    });

    return () => {
      socket.disconnect();
    };
  }, [accessToken, isHydrated, queryClient]);
}
