import { useCallback, useEffect } from "react";
import { useWebSocketStore } from "./slice";
import type { NotificationMessage } from "./types";
import { useAuthStore } from "@/features/auth/store/useAuthStore";
import { markAllNotificationsRead as markAllNotificationsReadApi } from "./api";

let socket: WebSocket | null = null;
let reconnectTimer: number | null = null;
/** Hozirgi socket qaysi token bilan ochilgani — role/foydalanuvchi almashganda qayta ulanish uchun */
let connectedToken: string | null = null;

const getWsUrl = () => {
  const base = import.meta.env.VITE_API_URL;

  return (
    base
      .replace("https://", "wss://")
      .replace("http://", "ws://")
      .replace("/api/v1", "") + "/ws/notifications"
  );
};

const WS_URL = getWsUrl();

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
    if (
      socket.readyState === WebSocket.OPEN ||
      socket.readyState === WebSocket.CONNECTING
    ) {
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
      id: String(
        parsed.id ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      ),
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
      closeSocket(reset);
      setError("WebSocket token topilmadi");
      return;
    }

    // Boshqa foydalanuvchi/role bilan ulangan bo'lsa — yopib, yangi token bilan qayta ulanish
    if (
      socket &&
      socket.readyState === WebSocket.OPEN &&
      connectedToken !== token
    ) {
      closeSocket(reset);
    }

    if (
      socket &&
      socket.readyState === WebSocket.OPEN &&
      connectedToken === token
    ) {
      return;
    }

    const connect = () => {
      try {
        setStatus("connecting");
        setError(null);
        connectedToken = token;
        const url = buildSocketUrl(token);
        socket = new WebSocket(url);

        socket.onopen = () => {
          setStatus("connected");
        };

        socket.onmessage = (event) => {
          const msg = safeParse(event.data);
          addNotification(msg);
        };

        socket.onerror = () => {
          setStatus("error");
          setError("WebSocket xatosi yuz berdi");
        };

        socket.onclose = () => {
          setStatus("closed");
          connectedToken = null;
          if (reconnectTimer) {
            window.clearTimeout(reconnectTimer);
          }
          reconnectTimer = window.setTimeout(() => {
            reconnectTimer = null;
            if (socket == null && useAuthStore.getState().accessToken) {
              connect();
            }
          }, 5000);
        };
      } catch (err) {
        setStatus("error");
        setError("WebSocket уланишда хатолик");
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
    markRead,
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
    markRead,
  };
}
