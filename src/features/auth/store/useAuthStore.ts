// src/features/auth/store/useAuthStore.ts
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { authApi } from "../api/authApi";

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
  logout: () => void;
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
          });

          localStorage.setItem("token", data.accessToken);
          localStorage.setItem("role", data.roles[0]);
          
        } catch (err: any) {
          console.error("Login error:", err);
          set({
            error: err?.response?.data?.message || "Login failed",
            loading: false,
          });
        }
      },

      logout: () => {
        localStorage.removeItem("token");
        localStorage.removeItem("role");
        localStorage.removeItem("auth-storage");
        set({
          user: null,
          accessToken: null,
          refreshToken: null,
        });
      },
    }),
    {
      name: "auth-storage", 
    }
  )
);
