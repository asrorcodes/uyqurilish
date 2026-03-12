import { api } from "@/shared/lib/axios";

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
