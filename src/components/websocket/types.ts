export type WebSocketStatus = "idle" | "connecting" | "connected" | "error" | "closed";

// Backenddan keladigan xabarlar uchun umumiy tip
export interface NotificationMessage {
  id: string;
  type?: string;
  title?: string;
  message?: string;
  createdAt?: string;
  url?: string;
  // Qo'shimcha ma'lumotlar (ish id, obyekt id va h.k.)
  payload?: Record<string, unknown>;
  // Xom JSON, kerak bo'lsa keyinchalik ishlatish uchun
  raw?: unknown;
}

