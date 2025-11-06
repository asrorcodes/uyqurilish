// src/features/auth/types/authTypes.ts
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
}

export interface AuthResponse {
  data: AuthData;
  message: string | null;
  statusCode: number;
  metadata: any;
}
