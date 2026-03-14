import { useCallback, useEffect } from "react";
import { useWebSocketStore } from "./slice";
import type { NotificationMessage } from "./types";
import { useAuthStore } from "@/features/auth/store/useAuthStore";
import { markAllNotificationsRead as markAllNotificationsReadApi } from "./api";

let socket: WebSocket | null = null;
let reconnectTimer: number | null = null;
/** Hozirgi socket qaysi token bilan ochilgani — role/foydalanuvchi almashganda qayta ulanish uchun */
let connectedToken: string | null = null;

const WS_URL = "ws://84.247.139.7:8081/ws/notifications";

function closeSocket(resetStore: () => void) {
  if (reconnectTimer != null) {
    window.clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }
  if (socket != null) {
    socket.onclose = null;
    socket.onerror = null;
    socket.onmessage = null;
    socket.onopen = null;
    if (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING) {
      socket.close();
    }
    socket = null;
  }
  connectedToken = null;
  resetStore();
}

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
      console.log("[WS] Token yo'q — socket yopiladi va notificationlar tozalanadi");
      closeSocket(reset);
      setError("WebSocket token topilmadi");
      return;
    }

    // Boshqa foydalanuvchi/role bilan ulangan bo'lsa — yopib, yangi token bilan qayta ulanish
    if (socket && socket.readyState === WebSocket.OPEN && connectedToken !== token) {
      console.log("[WS] Token o'zgardi (boshqa role/foydalanuvchi) — qayta ulanamiz");
      closeSocket(reset);
    }

    if (socket && socket.readyState === WebSocket.OPEN && connectedToken === token) {
      console.log("[WS] Socket allaqachon shu token bilan ochiq");
      return;
    }

    const connect = () => {
      try {
        setStatus("connecting");
        setError(null);
        connectedToken = token;
        const url = buildSocketUrl(token);
        console.log("[WS] Connecting...");
        socket = new WebSocket(url);

        socket.onopen = () => {
          console.log("[WS] Connected. Server xabar yuborganida [WS] NotificationMessage log'da chiqadi.");
          setStatus("connected");
        };

        socket.onmessage = (event) => {
          const msg = safeParse(event.data);
          console.log("[WS] NotificationMessage:", {
            id: msg.id,
            type: msg.type,
            title: msg.title,
            message: msg.message,
            createdAt: msg.createdAt,
            url: msg.url,
          });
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
          connectedToken = null;
          if (reconnectTimer) {
            window.clearTimeout(reconnectTimer);
          }
          reconnectTimer = window.setTimeout(() => {
            reconnectTimer = null;
            if (socket == null && useAuthStore.getState().accessToken) {
              console.log("[WS] Reconnecting...");
              connect();
            }
          }, 5000);
        };
      } catch (err) {
        console.error("WebSocket connection error:", err);
        setStatus("error");
        setError("WebSocket ulanishda xatolik");
        connectedToken = null;
      }
    };

    connect();

    return () => {
      // Cleanup faqat komponent unmount bo'lganda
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

