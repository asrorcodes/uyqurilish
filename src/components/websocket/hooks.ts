import { useCallback, useEffect } from "react";
import { useWebSocketStore } from "./slice";
import type { NotificationMessage } from "./types";
import { useAuthStore } from "@/features/auth/store/useAuthStore";
import { markAllNotificationsRead as markAllNotificationsReadApi } from "./api";

let socket: WebSocket | null = null;
let reconnectTimer: number | null = null;

const WS_URL = "ws://84.247.139.7:8081/ws/notifications";

function buildSocketUrl(token: string) {
  const url = new URL(WS_URL);
  url.searchParams.set("token", token);
  return url.toString();
}

function safeParse(data: string): NotificationMessage {
  try {
    const parsed = JSON.parse(data);
    return {
      id: String(parsed.id ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`),
      type: parsed.type,
      title: parsed.title,
      message: parsed.message ?? parsed.text ?? parsed.body,
      createdAt: parsed.createdAt ?? parsed.time ?? new Date().toISOString(),
      url: parsed.url,
      payload: parsed.payload,
      raw: parsed,
    };
  } catch {
    return {
      id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      message: data,
      createdAt: new Date().toISOString(),
      raw: data,
    };
  }
}

export function useWebSocketNotifications() {
  const { accessToken } = useAuthStore();
  const { setStatus, setError, addNotification, reset } = useWebSocketStore();

  useEffect(() => {
    const tokenFromStore = accessToken;
    const tokenFromStorage = window.localStorage.getItem("access_token");
    const token = tokenFromStore || tokenFromStorage || "";

    if (!token) {
      console.log("[WS] Token topilmadi, ulanmaymiz");
      setError("WebSocket token topilmadi");
      return;
    }

    if (socket && socket.readyState === WebSocket.OPEN) {
      // Allaqachon ulangan
      console.log("[WS] Socket already open, skip connect");
      return;
    }

    const connect = () => {
      try {
        setStatus("connecting");
        setError(null);
        const url = buildSocketUrl(token);
        console.log("[WS] Connecting to:", url);
        socket = new WebSocket(url);

        socket.onopen = () => {
          console.log("[WS] Connected");
          setStatus("connected");
        };

        socket.onmessage = (event) => {
          console.log("[WS] Message received:", event.data);
          const msg = safeParse(event.data);
          addNotification(msg);
        };

        socket.onerror = () => {
          console.error("[WS] Error event");
          setStatus("error");
          setError("WebSocket xatosi yuz berdi");
        };

        socket.onclose = () => {
          console.log("[WS] Closed");
          setStatus("closed");
          // Avtorizatsiya бор экан, reconnect harakat qilib ko'ramiz
          if (reconnectTimer) {
            window.clearTimeout(reconnectTimer);
          }
          reconnectTimer = window.setTimeout(() => {
            reconnectTimer = null;
            console.log("[WS] Reconnecting...");
            connect();
          }, 5000);
        };
      } catch (err) {
        console.error("WebSocket connection error:", err);
        setStatus("error");
        setError("WebSocket ulanishda xatolik");
      }
    };

    connect();

    return () => {
      // Cleanup faqat компонент unmount bo'lganda
    };
  }, [accessToken, setStatus, setError, addNotification, reset]);
}

export function useNotificationBell() {
  const {
    unreadCount,
    lastMessage,
    status,
    notifications,
    markAllRead: markAllReadStore,
  } = useWebSocketStore();

  const markAllRead = useCallback(async () => {
    try {
      await markAllNotificationsReadApi();
    } catch (_e) {
      // Backend xatolik bo'lsa ham lokal state ni tozalaymiz
    }
    markAllReadStore();
  }, [markAllReadStore]);

  return {
    unreadCount,
    lastMessage,
    status,
    notifications,
    markAllRead,
  };
}

