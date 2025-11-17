import { api } from '@/shared/lib/axios';
import type {
  UnitResponse,
  UnitSingleResponse,
  UnitCreateRequest,
  UnitUpdateRequest,
  UnitsParams,
} from '../types/index';

// ======================================
// UNITS API
// ======================================

// GET - Barcha o'lchov birliklarini olish (filterlash bilan)
export const unitsGet = async (params: UnitsParams): Promise<UnitResponse> => {
  const query = new URLSearchParams();

  query.append('page', String(params.page || 0));
  query.append('size', String(params.size || 20));

  if (params.search && params.search.trim() !== '')
    query.append('search', params.search);
  if (params.unitType) query.append('unitType', params.unitType);

  // Sort parameters
  if (params.sorts && params.sorts.length > 0) {
    params.sorts.forEach((sort) => {
      query.append('sort', `${sort.field},${sort.direction}`);
    });
  }

  const res = await api.get<UnitResponse>(
    `/resources/units?${query.toString()}`
  );
  return res.data;
};

// POST - Yangi o'lchov birligi qo'shish
export const unitCreate = async (
  data: UnitCreateRequest
): Promise<UnitSingleResponse> => {
  const res = await api.post<UnitSingleResponse>('/resources/units', data);
  return res.data;
};

// PUT - O'lchov birligini tahrirlash
export const unitUpdate = async (
  id: number,
  data: UnitUpdateRequest
): Promise<UnitSingleResponse> => {
  const res = await api.put<UnitSingleResponse>(`/resources/units/${id}`, data);
  return res.data;
};

// DELETE - O'lchov birligini o'chirish
export const unitDelete = async (id: number): Promise<void> => {
  await api.delete(`/resources/units/${id}`);
};
