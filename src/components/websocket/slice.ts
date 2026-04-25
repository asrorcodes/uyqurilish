import { create } from "zustand";
import type { NotificationMessage, WebSocketStatus } from "./types";

interface WebSocketState {
  status: WebSocketStatus;
  error: string | null;
  notifications: NotificationMessage[];
  unreadCount: number;
  lastMessage: NotificationMessage | null;
  setStatus: (status: WebSocketStatus) => void;
  setError: (error: string | null) => void;
  addNotification: (msg: NotificationMessage) => void;
  markRead: (id: string) => void;
  markAllRead: () => void;
  reset: () => void;
}

export const useWebSocketStore = create<WebSocketState>((set) => ({
  status: "idle",
  error: null,
  notifications: [],
  unreadCount: 0,
  lastMessage: null,
  setStatus: (status) => set({ status }),
  setError: (error) => set({ error }),
  addNotification: (msg) =>
    set((state) => {
      const exists = state.notifications.some((n) => n.id === msg.id);

      if (exists) {
        return {
          notifications: state.notifications.map((n) =>
            n.id === msg.id ? msg : n,
          ),
          lastMessage: msg,
        };
      }

      return {
        notifications: [msg, ...state.notifications].slice(0, 50),
        unreadCount: state.unreadCount + 1,
        lastMessage: msg,
      };
    }),
  markRead: (id) =>
    set((state) => ({
      notifications: state.notifications.filter((n) => n.id !== id),
      unreadCount: Math.max(0, state.unreadCount - 1),
    })),
  markAllRead: () => set({ notifications: [], unreadCount: 0 }),
  reset: () =>
    set({
      status: "idle",
      error: null,
      notifications: [],
      unreadCount: 0,
      lastMessage: null,
    }),
}));
