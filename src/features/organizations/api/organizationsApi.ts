import { api } from '@/shared/lib/axios';
import type {
  OrganizationCreateRequest,
  OrganizationResponse,
  OrganizationUpdateRequest,
  TariffResponse,
} from '../types';

export interface OrganizationsParams {
  page?: number;
  size?: number;
  sorts?: Array<{ field: string; direction: 'asc' | 'desc' }>;
}
export const organizationsGet = async (
  params: OrganizationsParams
): Promise<OrganizationResponse> => {
  const query = new URLSearchParams();

  query.append('page', String(params.page || 0));
  query.append('size', String(params.size || 10));

  if (params.sorts && params.sorts.length > 0) {
    params.sorts.forEach((sort) => {
      query.append('sort', `${sort.field},${sort.direction}`);
    });
  }

  const res = await api.get<OrganizationResponse>(
    `/super-admin/organizations?${query.toString()}`
  );
  return res.data;
};

export const organizationCreate = async (
  data: OrganizationCreateRequest
): Promise<void> => {
  const res = await api.post<void>('/super-admin/organizations', data);
  return res.data;
};

export const organizationsUpdate = async (
  id: number,
  data: OrganizationUpdateRequest
): Promise<void> => {
  const res = await api.put<void>(`/super-admin/organizations/${id}`, data);
  return res.data;
};

export const organizationDelete = async (id: number): Promise<void> => {
  const res = await api.delete<void>(`/super-admin/organizations/${id}`);
  return res.data;
};

export const getTariffs = async (): Promise<TariffResponse> => {
  const res = await api.get<TariffResponse>(`/super-admin/tariffs`);
  return res.data;
};