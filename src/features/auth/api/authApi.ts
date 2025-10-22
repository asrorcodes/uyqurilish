// src/features/auth/api/authApi.ts
import { api } from "@/shared/lib/axios";
import type { AuthResponse, LoginPayload } from "../types/authTypes";

export const authApi = {
  login: async (data: LoginPayload): Promise<AuthResponse> => {
    const response = await api.post<AuthResponse>("/auth", data);
    return response.data;
  },
};
