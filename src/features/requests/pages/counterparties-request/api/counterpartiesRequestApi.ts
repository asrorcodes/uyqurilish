import { api } from '@/shared/lib/axios';
import type { RequisitionResponse, RequisitionSubResponse } from '../types';

// ======================================
// COUNTERPARTIES REQUEST API
// ======================================

export interface RequisitionsParams {
  page?: number;
  size?: number;
  type?: string;
  status?: string;
  search?: string;
}

export interface RequisitionsResponse {
  data: RequisitionResponse[];
  metadata?: { page: number; size: number; total: number };
}

// GET - Barcha requisitionlarni olish
export const getRequisitions = async (
  params: RequisitionsParams
): Promise<RequisitionsResponse> => {
  const query = new URLSearchParams();

  query.append('page', String(params.page || 0));
  query.append('size', String(params.size || 100));
  query.append('search', params.search || '');
  if (params.type) {
    query.append('type', params.type);
  }
  if (params.status) {
    query.append('status', params.status);
  }

  const res = await api.get<RequisitionsResponse>(
    `/requisitions?${query.toString()}`
  );
  return res.data;
};

// GET - Requisition details olish
export const getRequisitionDetails = async (requisitionId: number) => {
  const res = await api.get<{ data: RequisitionSubResponse[] }>(
    `/requisitions/${requisitionId}/sub?status=REQUEST_MONEY_COUNTERPARTIES`
  );
  return res.data;
};

// POST - Pul so'rash
export const requestMoney = async (
  requisitionId: number,
  sourceId: number,
  amount: number,
  moneyTypeId: number
) => {
  const res = await api.post(
    `/requisitions/moneys/requests?requisitionId=${requisitionId}&sourceId=${sourceId}`,
    {
      amount,
      moneyTypeId,
    }
  );
  return res.data;
};

// PATCH - Request statusni o'zgartirish
export const updateRequestStatus = async (
  id: number,
  status: 'ACCEPTED' | 'REJECTED'
) => {
  const res = await api.patch(
    `/requisitions/moneys/requests/${id}/status?status=${status}`
  );
  return res.data;
};
