import { api } from "@/shared/lib/axios";

export interface NotificationsPageResponse {
  data: Array<{
    id: number;
    message: string;
    url: string | null;
    read: boolean;
    createdAt: string;
    sourceId: number | null;
    buildingId: number | null;
  }>;
  message: string | null;
  statusCode: number;
  metadata: {
    page: number;
    size: number;
    total: number;
  };
  time?: string;
}

/**
 * Notification tarixini olish (backend).
 * GET /notifications?page=0&size=20
 */
export const getNotifications = async (params: {
  page: number;
  size: number;
}): Promise<NotificationsPageResponse> => {
  const query = new URLSearchParams();
  query.set("page", String(params.page));
  query.set("size", String(params.size));
  const res = await api.get<NotificationsPageResponse>(
    `/notifications?${query.toString()}`,
  );
  return res.data;
};

/**
 * Барча билдиришномаларни ўқилган деб белгилаш (backend).
 * PATCH /notifications/all
 */
export const markAllNotificationsRead = async (): Promise<void> => {
  await api.patch("/notifications/all");
};

/**
 * Биров билдиришномани ўқилган деб белгилаш (backend).
 * PATCH /notifications/{id}
 */
export const markNotificationRead = async (id: number): Promise<void> => {
  await api.patch(`/notifications/${id}`);
};
