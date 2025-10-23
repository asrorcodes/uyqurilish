import { api } from "@/shared/lib/axios";
import type {
  EmployeeResponse,
  EmployeeItem,
  EmployeeCreateRequest,
  EmployeeUpdateRequest,
  MoneyTypeItem,
} from "../types/index";

// ======================================
// EMPLOYEES API
// ======================================

export interface EmployeesParams {
  page?: number;
  size?: number;
  searchText?: string;
  status?: "ACTIVE" | "INACTIVE" | "SUSPENDED" | null;
  buildingId?: number | null;
  roleId?: string | null;
}

// GET - Barcha xodimlarni olish (filterlash bilan)
export const employeesGet = async (
  params: EmployeesParams
): Promise<EmployeeResponse> => {
  const query = new URLSearchParams();

  query.append("page", String(params.page || 0));
  query.append("size", String(params.size || 10));

  if (params.searchText && params.searchText.trim() !== "")
    query.append("searchText", params.searchText);
  if (params.status) query.append("status", params.status);
  if (params.buildingId) query.append("buildingId", String(params.buildingId));
  if (params.roleId) query.append("roleId", params.roleId);

  const res = await api.get<EmployeeResponse>(
    `/hr/staffs?${query.toString()}`
  );
  return res.data;
};

// POST - Yangi xodim qo'shish
export const employeeCreate = async (
  data: EmployeeCreateRequest
): Promise<EmployeeItem> => {
  const res = await api.post<EmployeeItem>("/hr/staffs", data);
  return res.data;
};

// PUT - Xodimni tahrirlash
export const employeeUpdate = async (
  id: number,
  data: EmployeeUpdateRequest
): Promise<EmployeeItem> => {
  const res = await api.put<EmployeeItem>(`/hr/staffs/${id}`, data);
  return res.data;
};

// DELETE - Xodimni o'chirish
export const employeeDelete = async (id: number): Promise<void> => {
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
