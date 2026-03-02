// src/features/auth/api/authApi.ts
import { api } from "@/shared/lib/axios";
import type {
  AuthResponse,
  LoginPayload,
  RefreshAuthResponse,
  RefreshTokenPayload,
} from "../types/authTypes";

export interface PasswordVerifyRequest {
  password: string;
}

export interface PasswordVerifyResponse {
  data: {
    token: string;
  };
  message: string;
  statusCode: number;
  metadata: {};
}

export interface PasswordChangeRequest {
  token: string;
  password: string;
}

export const authApi = {
  login: async (data: LoginPayload): Promise<AuthResponse> => {
    const response = await api.post<AuthResponse>("/auth", data);
    return response.data;
  },
  refreshToken: async (data: RefreshTokenPayload): Promise<RefreshAuthResponse> => {
    const response = await api.post<RefreshAuthResponse>("/auth/tokens", data);
    return response.data;
  },
  verifyPassword: async (data: PasswordVerifyRequest): Promise<PasswordVerifyResponse> => {
    const response = await api.post<PasswordVerifyResponse>("/me/passwords/verify", data);
    return response.data;
  },
  changePassword: async (data: PasswordChangeRequest): Promise<void> => {
    await api.put("/me/passwords", data);
  },
};
