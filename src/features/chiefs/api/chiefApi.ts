import { api } from '@/shared/lib/axios';
import type {
  ChiefResponse,
  ChiefItem,
  ChiefCreateRequest,
  ChiefUpdateRequest,
  MoneyTypeItem,
  ChiefDisplayItem,
  HistoryItem,
} from '../types/index';

// ======================================
// CHIEFS API
// ======================================

export interface ChiefsParams {
  page?: number;
  size?: number;
  search?: string;
  status?: 'ACTIVE' | 'INACTIVE' | 'SUSPENDED' | null;
  buildingId?: number[] | null;
  roleId?: string | null;
  sorts?: Array<{ field: string; direction: 'asc' | 'desc' }>; // Sort parameters
  start: string;
  end: string;
}

// GET - Barcha birgadorlarni olish (filterlash bilan, role=CHIEF)
export const chiefsGet = async (
  params: ChiefsParams
): Promise<ChiefResponse<ChiefDisplayItem>> => {
  const query = new URLSearchParams();

  query.append('page', String(params.page || 0));
  query.append('size', String(params.size || 10));

  if (params.search && params.search.trim() !== '')
    query.append('search', params.search);
  if (params.start) query.append('start', params.start);
  if (params.end) query.append('end', params.end);
  if (params.buildingId?.length) {
    params.buildingId.forEach((id) => query.append('buildingIds', String(id)));
  }

  // Add sort parameters
  if (params.sorts && params.sorts.length > 0) {
    params.sorts.forEach((sort) => {
      query.append('sort', `${sort.field},${sort.direction}`);
    });
  }

  const res = await api.get<ChiefResponse<ChiefDisplayItem>>(
    `/reports/chiefs?${query.toString()}`
  );
  return res.data;
};

// API response uchun umumiy tip
interface ApiResponse<T> {
  data: T;
  message: string | null;
  statusCode: number;
  metadata: any;
}

// getOneChief funksiyasini o'zgartirish
export const getOneChief = async (id: number): Promise<ChiefItem> => {
  const res = await api.get<ApiResponse<ChiefItem>>(`/hr/staffs/${id}`);
  return res.data.data;
};

export const getHistory = async (id: number): Promise<HistoryItem> => {
  const res = await api.get<ApiResponse<HistoryItem>>(
    `/reports/chiefs/${id}/histories`
  );
  return res.data.data;
};

// POST - Yangi birgador qo'shish
export const chiefCreate = async (
  data: ChiefCreateRequest
): Promise<ChiefItem> => {
  const res = await api.post<ChiefItem>('/hr/staffs', data);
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
  const res = await api.get<MoneyTypesResponse>('/moneys/types');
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
  const res = await api.get<RoleResponse>('/hr/staffs/roles');
  return res.data;
};
