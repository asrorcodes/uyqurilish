import { api } from '@/shared/lib/axios';
import type {
  CreateTariffRequest,
  TariffResponse,
  UpdateTariffRequest,
} from '../types';

export interface OrganizationsParams {
  page?: number;
  size?: number;
  sorts?: Array<{ field: string; direction: 'asc' | 'desc' }>;
}

export const tariffCreate = async (
  data: CreateTariffRequest
): Promise<void> => {
  const res = await api.post<void>('/super-admin/tariffs', data);
  return res.data;
};

export const tariffUpdate = async (
  id: number,
  data: UpdateTariffRequest
): Promise<void> => {
  const res = await api.put<void>(`/super-admin/tariffs/${id}`, data);
  return res.data;
};

export const tariffDelete = async (id: number): Promise<void> => {
  const res = await api.delete<void>(`/super-admin/tariffs/${id}`);
  return res.data;
};

export const getTariffs = async (): Promise<TariffResponse> => {
  const res = await api.get<TariffResponse>(`/super-admin/tariffs`);
  return res.data;
};
