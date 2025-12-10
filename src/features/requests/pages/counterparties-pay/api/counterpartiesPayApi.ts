import { api } from '@/shared/lib/axios';
import type { RequisitionResponse, RequisitionSubResponse } from '../types';

// ======================================
// COUNTERPARTIES PAY API
// ======================================

export interface RequisitionsParams {
  page?: number;
  size?: number;
  type?: string;
  status?: string;
  search: string;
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
  query.append('search', params.search);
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
    `/requisitions/${requisitionId}/sub?status=MADE_MONEY_COUNTERPARTIES`
  );
  return res.data;
};

// POST - Pul berish
export const payRequisition = async (
  requisitionId: number,
  amount: number,
  sourceId: number,
  tagsRequest: any[] = [],
  requestMoneyId?: number
) => {
  const res = await api.post(`/accountant/requisitions/${requisitionId}/pay`, {
    amount,
    sourceId,
    tagsRequest,
    ...(requestMoneyId !== undefined && { requestMoneyId }),
  });
  return res.data;
};
