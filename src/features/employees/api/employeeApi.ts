import { api } from '@/shared/lib/axios';
import type {
  EmployeeResponse,
  EmployeeItem,
  EmployeeCreateRequest,
  EmployeeUpdateRequest,
  MoneyTypeItem,
} from '../types/index';
import type { AxiosResponse } from 'axios';

// ======================================
// EMPLOYEES API
// ======================================

export interface EmployeesParams {
  page?: number;
  size?: number;
  search?: string;
  status?: 'ACTIVE' | 'DISABLED' | 'DELETED' | null;
  buildingId?: number | null;
  roleId?: string | null;
  sorts?: Array<{ field: string; direction: 'asc' | 'desc' }>; // Sort parameters
}

// GET - Barcha xodimlarni olish (filterlash bilan)
export const employeesGet = async (
  params: EmployeesParams
): Promise<EmployeeResponse> => {
  const query = new URLSearchParams();

  query.append('page', String(params.page || 0));
  query.append('size', String(params.size || 10));

  if (params.search && params.search.trim() !== '')
    query.append('search', params.search);
  if (params.status) query.append('status', params.status);
  if (params.buildingId) query.append('buildingId', String(params.buildingId));
  if (params.roleId) query.append('roleId', params.roleId);

  // Add sort parameters
  if (params.sorts && params.sorts.length > 0) {
    params.sorts.forEach((sort) => {
      query.append('sort', `${sort.field},${sort.direction}`);
    });
  }

  const res = await api.get<EmployeeResponse>(`/hr/staffs?${query.toString()}`);
  return res.data;
};

// POST - Yangi xodim qo'shish
export const employeeCreate = async (
  data: EmployeeCreateRequest
): Promise<AxiosResponse> => {
  const res = await api.post<AxiosResponse>('/hr/staffs', data);
  return res;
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
  const res = await api.get<MoneyTypesResponse>('/moneys/types');
  return res.data;
};
