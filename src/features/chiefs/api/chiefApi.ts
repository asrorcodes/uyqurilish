import { api } from "@/shared/lib/axios";
import type {
  ChiefResponse,
  ChiefItem,
  ChiefCreateRequest,
  ChiefUpdateRequest,
  MoneyTypeItem,
} from "../types/index";

// ======================================
// CHIEFS API
// ======================================

export interface ChiefsParams {
  page?: number;
  size?: number;
  search?: string;
  status?: "ACTIVE" | "INACTIVE" | "SUSPENDED" | null;
  buildingId?: number | null;
  roleId?: string | null;
  sorts?: Array<{ field: string; direction: 'asc' | 'desc' }>; // Sort parameters
}

// GET - Barcha birgadorlarni olish (filterlash bilan, role=CHIEF)
export const chiefsGet = async (
  params: ChiefsParams
): Promise<ChiefResponse> => {
  const query = new URLSearchParams();

  query.append("page", String(params.page || 0));
  query.append("size", String(params.size || 10));

  if (params.search && params.search.trim() !== "")
    query.append("search", params.search);
  if (params.status) query.append("status", params.status);
  if (params.buildingId) query.append("buildingId", String(params.buildingId));
  if (params.roleId) query.append("roleId", params.roleId);
  
  // Add sort parameters
  if (params.sorts && params.sorts.length > 0) {
    params.sorts.forEach((sort) => {
      query.append("sort", `${sort.field},${sort.direction}`);
    });
  }
  
  // role=CHIEF qo'shamiz
  query.append("role", "CHIEF");

  const res = await api.get<ChiefResponse>(
    `/me/staffs?${query.toString()}`
  );
  return res.data;
};

// POST - Yangi birgador qo'shish
export const chiefCreate = async (
  data: ChiefCreateRequest
): Promise<ChiefItem> => {
  const res = await api.post<ChiefItem>("/hr/staffs", data);
  return res.data;
};

// PUT - Birgadorni tahrirlash
export const chiefUpdate = async (
  id: number,
  data: ChiefUpdateRequest
): Promise<ChiefItem> => {
  const res = await api.put<ChiefItem>(`/hr/staffs/${id}`, data);
  return res.data;
};

// DELETE - Birgadorni o'chirish
export const chiefDelete = async (id: number): Promise<void> => {
  await api.delete(`/hr/staffs/${id}`);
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

// ======================================
// ROLES API
// ======================================

export interface RoleResponse {
  data: Array<{ id: string; name: string }>;
  message: string | null;
  statusCode: number;
}

export const getRoles = async (): Promise<RoleResponse> => {
  const res = await api.get<RoleResponse>("/hr/staffs/roles");
  return res.data;
};

