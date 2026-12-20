import axios, {
  AxiosError,
  type AxiosRequestConfig,
  type InternalAxiosRequestConfig,
} from "axios";
import { useAuthStore } from "@/stores/auth.store";

interface RetryConfig extends AxiosRequestConfig {
  _retry?: boolean;
}

export const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL,
  headers: { "Content-Type": "application/json" },
});

export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError<{ message?: unknown }>(error)) {
    const message = error.response?.data?.message;
    if (typeof message === "string" && message.trim()) return message;
  }
  return fallback;
}

let isRefreshing = false;
let queuedRequests: Array<{
  resolve: (token: string) => void;
  reject: (error: unknown) => void;
}> = [];

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const accessToken = useAuthStore.getState().accessToken;
  if (accessToken) config.headers.Authorization = `Bearer ${accessToken}`;
  return config;
});

api.interceptors.response.use(
  (response) => {
    const data = response.data as { success?: boolean; data?: unknown };
    return { ...response, data: data.success && "data" in data ? data.data : response.data };
  },
  async (error: AxiosError<{ message?: string }>) => {
    const originalRequest = error.config as RetryConfig | undefined;
    const status = error.response?.status;
    const requestPath = originalRequest?.url?.split(/[?#]/, 1)[0] ?? "";
    const isAuthSubmission = ["/auth/login", "/auth/register-hotel"].some((path) =>
      requestPath.endsWith(path),
    );

    if (status === 401 && originalRequest && !originalRequest._retry && !isAuthSubmission) {
      originalRequest._retry = true;
      const refreshToken = useAuthStore.getState().refreshToken;

      if (!refreshToken) {
        useAuthStore.getState().logout();
        if (typeof window !== "undefined") window.location.replace("/login");
        return Promise.reject(error);
      }

      if (isRefreshing) {
        try {
          const token = await new Promise<string>((resolve, reject) => {
            queuedRequests.push({ resolve, reject });
          });
          originalRequest.headers = {
            ...(originalRequest.headers ?? {}),
            Authorization: `Bearer ${token}`,
          };
          return api(originalRequest);
        } catch (queueError) {
          return Promise.reject(queueError);
        }
      }

      isRefreshing = true;
      try {
        const response = await axios.post(
          `${process.env.NEXT_PUBLIC_API_URL}/auth/refresh-token`,
          { refreshToken },
        );
        const payload = response.data?.data ?? response.data;
        const accessToken = payload.accessToken as string;
        const nextRefreshToken = payload.refreshToken as string | undefined;
        useAuthStore.getState().updateTokens(accessToken, nextRefreshToken);
        queuedRequests.forEach((request) => request.resolve(accessToken));
        queuedRequests = [];
        originalRequest.headers = {
          ...(originalRequest.headers ?? {}),
          Authorization: `Bearer ${accessToken}`,
        };
        return api(originalRequest);
      } catch (refreshError) {
        queuedRequests.forEach((request) => request.reject(refreshError));
        queuedRequests = [];
        useAuthStore.getState().logout();
        if (typeof window !== "undefined") window.location.replace("/login");
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    if (status === 403) {
      const message = error.response?.data?.message?.toLowerCase() ?? "";
      if (
        message.includes("subscription") &&
        typeof window !== "undefined" &&
        !window.location.pathname.includes("/dashboard/subscription")
      ) {
        window.location.replace("/dashboard/subscription");
      }
    }
    return Promise.reject(error);
  },
);
