import axios from "axios";
import type { PublicOrderStatus } from "@/types/public-menu.types";

const activeOrdersChangedEvent = "easymenu-active-orders-changed";

export function getActiveOrdersStorageKey(qrToken: string) {
  return `easymenu_active_orders_${qrToken}`;
}

export function subscribeToActiveOrderChanges(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(activeOrdersChangedEvent, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(activeOrdersChangedEvent, onChange);
  };
}

export function getActiveOrdersSnapshot(qrToken: string) {
  return window.localStorage.getItem(getActiveOrdersStorageKey(qrToken)) ?? "[]";
}

export function notifyActiveOrderChanges() {
  window.dispatchEvent(new Event(activeOrdersChangedEvent));
}

export function isActiveOrderStatus(status: PublicOrderStatus) {
  return status !== "COMPLETED" && status !== "CANCELLED";
}

export function getApiErrorStatus(error: unknown) {
  return axios.isAxiosError(error) ? error.response?.status : undefined;
}

export function formatMenuPrice(value: number, currency: string, locale: string) {
  return new Intl.NumberFormat(locale === "bn" ? "bn-BD" : "en-BD", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(value);
}
