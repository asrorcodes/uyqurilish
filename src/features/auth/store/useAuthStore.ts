// src/features/auth/store/useAuthStore.ts
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { authApi } from "../api/authApi";
import { queryClient } from "@/lib/queryClient";
import {
  clearPermissions,
  savePermissionsToStorage,
} from "@/shared/common/permissionApi";

interface AuthState {
  user: {
    username: string;
    roles: string[];
  } | null;
  accessToken: string | null;
  refreshToken: string | null;
  loading: boolean;
  error: string | null;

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
            user: { username, roles: data.roles },
            accessToken: data.accessToken,
            refreshToken: data.refreshToken,
            loading: false,
            error: null,
          });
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
          const data = res.data;

          localStorage.setItem("token", data.accessToken);
          if (data.permission && data.permission.length > 0) {
            savePermissionsToStorage(data.permission);
          }

          set({
            accessToken: data.accessToken,
            refreshToken: data.refreshToken,
          });
          return true;
        } catch (err: any) {
          console.error("Refresh token error:", err);
          // Refresh token ham ishlamasa, logout qilish
          useAuthStore.getState().logout();
          return false;
        }
      },

      logout: async () => {
        clearPermissions();
        await queryClient.clear();
        localStorage.clear();
        sessionStorage.clear();
        set({
          user: null,
          accessToken: null,
          refreshToken: null,
          error: null,
        });
      },

      clearError: () => set({ error: null }),
    }),
    {
      name: "auth-storage",
      // error va loading ni saqlamaslik — login sahifasiga kirganda eski "Login failed" ko‘rinmasin
      partialize: (state) => ({
        user: state.user,
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
      }),
    },
  ),
);
