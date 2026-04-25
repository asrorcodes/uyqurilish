import axios, { AxiosError } from "axios";
import type { InternalAxiosRequestConfig } from "axios";
import { useAuthStore } from "@/features/auth/store/useAuthStore";

/** Auth session tugaganda xato toast'larni suppress qilish uchun flag */
let _isAuthRedirecting = false;
export function isAuthRedirecting() {
  return _isAuthRedirecting;
}
export function resetAuthRedirecting() {
  _isAuthRedirecting = false;
}

const BASE_URL =
  import.meta.env.VITE_API_URL || "http://195.158.16.140:8083/api/v1";

export const api = axios.create({
  baseURL: BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  // Refresh token so'rovida header'da token yuborilmasin — faqat body'da token
  const isRefreshRequest = config.url?.includes("/auth/tokens");
  if (!isRefreshRequest) {
    const token = useAuthStore.getState().accessToken;
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

let isRefreshing = false;
let failedQueue: Array<{
  resolve: (value?: unknown) => void;
  reject: (error?: unknown) => void;
}> = [];

const processQueue = (
  error: AxiosError | null,
  token: string | null = null,
) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & {
      _retry?: boolean;
    };

    // Auth endpointlarga yoki network xatolariga tegmaymiz
    if (originalRequest.url?.includes("/auth") || !error.response) {
      return Promise.reject(error);
    }

    // 401 — token muddati o'tgan
    if (error.response.status === 401 && !originalRequest._retry) {
      // Boshqa request allaqachon refresh qilayotgan bo'lsa — navbatga turamiz
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            if (originalRequest.headers) {
              originalRequest.headers.Authorization = `Bearer ${token}`;
            }
            return api(originalRequest);
          })
          .catch((err) => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        // Store dagi refresh() metodini chaqiramiz — logika u yerda
        const success = await useAuthStore.getState().refresh();

        if (!success) {
          // refresh() ichida logout allaqachon chaqirilgan
          _isAuthRedirecting = true;
          processQueue(error, null);
          return Promise.reject(error);
        }

        // Yangi token — store dan o'qiymiz (refresh() set qilib qo'ydi)
        const newToken = useAuthStore.getState().accessToken;

        processQueue(null, newToken);

        if (originalRequest.headers) {
          originalRequest.headers.Authorization = `Bearer ${newToken}`;
        }
        return api(originalRequest);
      } catch (refreshError) {
        _isAuthRedirecting = true;
        processQueue(refreshError as AxiosError, null);
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  },
);
