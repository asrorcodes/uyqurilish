// src/features/auth/store/useAuthStore.ts
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { authApi } from "../api/authApi";
import { resetAuthRedirecting } from "@/shared/lib/axios";
import { queryClient } from "@/lib/queryClient";
import {
  clearPermissions,
  savePermissionsToStorage,
} from "@/shared/common/permissionApi";

interface AuthState {
  user: {
    username: string;
    roles: string[];
    organizationName?: string;
  } | null;
  accessToken: string | null;
  refreshToken: string | null;
  loading: boolean;
  error: string | null;
  /** Persist localStorage dan yuklangan bo‘lsa true — redirect dan oldin kutish uchun */
  _hasHydrated: boolean;

  login: (username: string, password: string) => Promise<void>;
  refresh: () => Promise<boolean>;
  logout: () => Promise<void>;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      accessToken: null,
      refreshToken: null,
      loading: false,
      error: null,
      _hasHydrated: false,

      login: async (username, password) => {
        set({ loading: true, error: null });
        try {
          const res = await authApi.login({ username, password });
          const data = res.data;

          localStorage.setItem("token", data.accessToken);
          localStorage.setItem("role", data.roles[0]);

          // Ruxsatlar auth response ichida keladi — alohida permission so'rovi yo'q
          savePermissionsToStorage(data.permission ?? []);

          set({
            user: {
              username,
              roles: data.roles,
              organizationName: data.organizationName,
            },
            accessToken: data.accessToken,
            refreshToken: data.refreshToken,
            loading: false,
            error: null,
          });

          // Login muvaffaqiyatli — auth redirect flagini tozalash
          resetAuthRedirecting();
        } catch (err: any) {
          console.error("Login error:", err);
          set({
            error: err?.response?.data?.message || "Login failed",
            loading: false,
          });
        }
      },

      refresh: async () => {
        const state = useAuthStore.getState();
        if (!state.refreshToken) {
          return false;
        }

        try {
          const res = await authApi.refreshToken({ token: state.refreshToken });
          // Backend { data: { accessToken, refreshToken } } formatida javob qaytaradi
          const data = res.data;
          if (!data?.accessToken || !data?.refreshToken) {
            console.error(
              "Refresh token response: accessToken/refreshToken yo‘q",
              res,
            );
            useAuthStore.getState().logout();
            return false;
          }

          localStorage.setItem("token", data.accessToken);
          if (
            data.permission &&
            Array.isArray(data.permission) &&
            data.permission.length > 0
          ) {
            savePermissionsToStorage(data.permission);
          }

          set({
            accessToken: data.accessToken,
            refreshToken: data.refreshToken,
          });
          return true;
        } catch (err: any) {
          const status = err?.response?.status;
          console.error(
            "Refresh token error:",
            err?.response?.data ?? err.message,
            "status:",
            status,
          );
          // Faqat refresh token invalid/expired (401/403) bo‘lsa logout — tarmoq yoki 5xx da foydalanuvchi qoladi
          if (status === 401 || status === 403) {
            useAuthStore.getState().logout();
          }
          return false;
        }
      },

      logout: async () => {
        const currentRefreshToken = useAuthStore.getState().refreshToken;
        // Backenddagi barcha tokenlarni yaroqsiz qilish uchun logout endpoint'iga refreshToken yuboramiz
        try {
          await authApi.logout(currentRefreshToken);
        } catch (e) {
          // Agar bu yerda xato bo‘lsa ham, local tarafdan logout davom etadi
          // eslint-disable-next-line no-console
          console.error("Backend logout error:", e);
        }

        clearPermissions();
        await queryClient.clear();
        localStorage.clear();
        sessionStorage.clear();
        set({
          user: null,
          accessToken: null,
          refreshToken: null,
          error: null,
          _hasHydrated: true,
        });
      },

      clearError: () => set({ error: null }),
    }),
    {
      name: "auth-storage",
      // error, loading, _hasHydrated ni saqlamaslik
      partialize: (state) => ({
        user: state.user,
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
      }),
      onRehydrateStorage: () => (_state, err) => {
        if (err) return;
        useAuthStore.setState({ _hasHydrated: true });
      },
    },
  ),
);
