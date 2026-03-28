import { api } from "@/shared/lib/axios";
import type {
  AdminResponse,
  AdminItem,
  AdminCreateRequest,
  AdminUpdateRequest,
  MoneyTypeItem,
} from "../types/index";

// ======================================
// EMPLOYEES API
// ======================================

export interface AdminsParams {
  page?: number;
  size?: number;
  search?: string;
  status?: "ACTIVE" | "DISABLED" | "DELETED" | null;
  buildingId?: number | null;
  roleId?: string | null;
  sorts?: Array<{ field: string; direction: "asc" | "desc" }>; // Sort parameters
}

// GET - Barcha xodimlarni olish (filterlash bilan)
export const adminsGet = async (
  params: AdminsParams,
): Promise<AdminResponse> => {
  const query = new URLSearchParams();

  query.append("page", String(params.page || 0));
  query.append("size", String(params.size || 10));

  if (params.search && params.search.trim() !== "")
    query.append("search", params.search);
  if (params.status) query.append("status", params.status);
  if (params.buildingId) query.append("buildingId", String(params.buildingId));

  // Add sort parameters
  if (params.sorts && params.sorts.length > 0) {
    params.sorts.forEach((sort) => {
      query.append("sort", `${sort.field},${sort.direction}`);
    });
  }

  query.append("role", "ADMIN");

  const res = await api.get<AdminResponse>(
    `/super-admin/users?${query.toString()}`,
  );
  return res.data;
};

// POST - Yangi xodim qo'shish
export const adminCreate = async (
  id: number,
  data: AdminCreateRequest,
): Promise<AdminItem> => {
  const res = await api.post<AdminItem>(
    `/super-admin/organizations/${id}/users`,
    data,
  );
  return res.data;
};

// PUT - Xodimni tahrirlash
export const adminUpdate = async (
  id: number,
  data: AdminUpdateRequest,
): Promise<AdminItem> => {
  const res = await api.put<AdminItem>(`/hr/staffs/${id}`, data);
  return res.data;
};

// DELETE - Xodimni o'chirish
export const adminDelete = async (id: number): Promise<void> => {
  await api.delete(`/super-admin/organizations/users/${id}`);
};

// ======================================
// MONEY TYPES API (Reuse from workplan)
// ======================================

export interface MoneyTypesResponse {
  data: MoneyTypeItem[];
  message: string | null;
  statusCode: number;
  metadata: null;
}

export const getMoneyTypes = async (): Promise<MoneyTypesResponse> => {
  const res = await api.get<MoneyTypesResponse>("/moneys/types");
  return res.data;
};
