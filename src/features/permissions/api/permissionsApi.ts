import { api } from "@/shared/lib/axios";
import type {
  PermissionsResponse,
  PermissionItem,
  PermissionCreateRequest,
  PermissionUpdateRequest,
} from "../types/index";

// ======================================
// PERMISSIONS API
// ======================================

// GET - Barcha permissionlarni olish
export const permissionsGet = async (): Promise<PermissionsResponse> => {
  const res = await api.get<PermissionsResponse>("/configurations");
  return res.data;
};

// POST - Yangi permission qo'shish
export const permissionCreate = async (
  data: PermissionCreateRequest
): Promise<PermissionItem> => {
  const res = await api.post<PermissionItem>("/configurations", data);
  return res.data;
};

// PUT - Permission ni tahrirlash
export const permissionUpdate = async (
  id: number,
  data: PermissionUpdateRequest
): Promise<PermissionItem> => {
  const res = await api.put<PermissionItem>(`/configurations/${id}`, data);
  return res.data;
};

// DELETE - Permission ni o'chirish
export const permissionDelete = async (id: number): Promise<void> => {
  await api.delete(`/configurations/${id}`);
};

