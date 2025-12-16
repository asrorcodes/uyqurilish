import type { Metadata } from '@/features/employees/types';
import { api } from '@/shared/lib/axios';

export interface MoneyTypesParams {
  page?: number;
  size?: number;
  sort?: string[];
}

export interface MoneyTypesResponse {
  data: MoneyTypeItem[];
  message: string | null;
  statusCode: number;
  metadata: Metadata;
}

export interface MoneyTypeItem {
  id: number;
  name: string;
  code: string;
}

export interface MoneyTypeCreateRequest {
  name: string;
  code: string;
}

export interface MoneyTypeUpdateRequest extends MoneyTypeCreateRequest {}

export const getMoneyTypes = async (
  params: MoneyTypesParams = {}
): Promise<MoneyTypesResponse> => {
  const query = new URLSearchParams();

  if (params.page !== undefined) {
    query.append('page', String(params.page));
  }
  if (params.size !== undefined) {
    query.append('size', String(params.size));
  }
  if (params.sort && params.sort.length > 0) {
    params.sort.forEach((sortItem) => {
      query.append('sort', sortItem);
    });
  }

  const res = await api.get<MoneyTypesResponse>(
    `/accountant/money-types?${query.toString()}`
  );
  return res.data;
};

export const createMoneyType = async (
  data: MoneyTypeCreateRequest
): Promise<MoneyTypeItem> => {
  const res = await api.post<MoneyTypeItem>('/accountant/money-types', data);
  return res.data;
};

export const updateMoneyType = async (
  id: number,
  data: MoneyTypeUpdateRequest
): Promise<MoneyTypeItem> => {
  const res = await api.put<MoneyTypeItem>(
    `/accountant/money-types/${id}`,
    data
  );
  return res.data;
};

export const deleteMoneyType = async (id: number): Promise<void> => {
  await api.delete(`/accountant/money-types/${id}`);
};
