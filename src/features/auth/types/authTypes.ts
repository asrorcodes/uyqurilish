// src/features/auth/types/authTypes.ts
import type { PermissionItem } from "@/shared/common/permissionApi";

export interface LoginPayload {
  username: string;
  password: string;
}

export interface RefreshTokenPayload {
  token: string;
}

export interface AuthData {
  accessToken: string;
  refreshToken: string;
  roles: string[];
  /** Backend login response da permission ham qaytadi — alohida permission so‘rovi shart emas */
  permission?: PermissionItem[];
}

export interface AuthResponse {
  data: AuthData;
  message: string | null;
  statusCode: number;
  metadata: any;
}
