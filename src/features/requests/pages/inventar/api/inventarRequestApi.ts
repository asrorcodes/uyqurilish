import { api } from '@/shared/lib/axios';
import type { RequisitionResponse, RequisitionSubResponse } from '../types';

// ======================================
// INVENTAR REQUEST API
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
    `/requisitions/${requisitionId}/sub?status=RESOURCE`
  );
  return res.data;
};

// PATCH - Status o'zgartirish
export const updateRequisitionStatus = async (
  requisitionId: number,
  status: string
) => {
  const res = await api.patch(
    `/requisitions/${requisitionId}/status?status=${status}`
  );
  return res.data;
};

// PUT - Resource yangilash (item saqlash)
export const updateResource = async (params: {
  id: number;
  amount: number;
  moneyTypeId: string;
  price: number;
  sourceId: string;
  requisitionId: string;
}) => {
  const query = new URLSearchParams({
    id: String(params.id),
    amount: String(params.amount),
    moneyTypeId: params.moneyTypeId,
    price: String(params.price),
    sourceId: params.sourceId,
    requisitionId: params.requisitionId,
  });

  const res = await api.put(`/requisitions/resources?${query.toString()}`);
  return res.data;
};

// PUT - Barcha resources larni yangilash
export interface UpdateAllResourcesItem {
  id: number;
  amount: number;
  moneyTypeId: number;
  price: number;
  sourceId: number;
}

export const updateAllResources = async (
  requisitionId: number,
  items: UpdateAllResourcesItem[]
) => {
  const res = await api.put(
    `/requisitions/resources/all?requisitionId=${requisitionId}`,
    items
  );
  return res.data;
};

// DELETE - Requisition ni o'chirish
export const deleteRequisition = async (requisitionId: number) => {
  const res = await api.delete(`/requisitions/${requisitionId}/batch-delete`);
  return res.data;
};
