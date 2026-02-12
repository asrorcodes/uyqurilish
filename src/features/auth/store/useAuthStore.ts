// src/features/auth/store/useAuthStore.ts
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { authApi } from "../api/authApi";
import { queryClient } from "@/lib/queryClient";
import { fetchAndSavePermissions } from "@/shared/common/permissionApi";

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

          set({
            user: { username, roles: data.roles },
            accessToken: data.accessToken,
            refreshToken: data.refreshToken,
            loading: false,
            error: null
          });

          localStorage.setItem("token", data.accessToken);
          localStorage.setItem("role", data.roles[0]);

          // Login dan keyin permissions ni bir marta API dan olib localStorage ga saqlash
          try {
            await fetchAndSavePermissions();
          } catch (permErr) {
            console.warn("Permissions fetch after login failed:", permErr);
          }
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

          set({
            accessToken: data.accessToken,
            refreshToken: data.refreshToken,
          });

          localStorage.setItem("token", data.accessToken);
          return true;
        } catch (err: any) {
          console.error("Refresh token error:", err);
          // Refresh token ham ishlamasa, logout qilish
          useAuthStore.getState().logout();
          return false;
        }
      },

      logout: async () => {
        // 1. React Query cache'ni 100% tozalash (QA / ko'p account — aralashmasin)
        await queryClient.clear();
        // 2. Barcha storage'larni tozalash
        localStorage.clear();
        sessionStorage.clear();
        // 3. Zustand store'ni tozalash
        set({
          user: null,
          accessToken: null,
          refreshToken: null,
          error: null
        });
        // 4. Login sahifasiga yo'naltirish
        // window.location.href = "/auth";cccccc
      },
    }),
    {
      name: "auth-storage", 
    }
  )
);
