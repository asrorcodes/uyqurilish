import { api } from '@/shared/lib/axios';
import type {
  MoneyRequisitionsResponse,
  MoneyRequisitionsParams,
  MoneyRequisitionStatus,
} from '../types';

const BASE = '/money-requisitions';

/**
 * GET - Pul so'rovlari ro'yxati (filterlar bilan)
 * status, from, to, buildingId, search, page, size
 */
export const getMoneyRequisitions = async (
  params: MoneyRequisitionsParams
): Promise<MoneyRequisitionsResponse> => {
  const query = new URLSearchParams();

  if (params.status) query.append('status', params.status);
  if (params.from) query.append('from', params.from);
  if (params.to) query.append('to', params.to);
  if (params.buildingId != null) query.append('buildingId', String(params.buildingId));
  if (params.userId != null) query.append('userId', String(params.userId));
  if (params.search) query.append('search', params.search);
  query.append('page', String(params.page ?? 0));
  query.append('size', String(params.size ?? 20));

  const res = await api.get<MoneyRequisitionsResponse>(`${BASE}?${query.toString()}`);
  return res.data;
};

/**
 * PATCH - Pul so'rovining statusini o'zgartirish
 * status: PENDING | ACCEPTED | ARCHIVED
 */
export const updateMoneyRequisitionStatus = async (
  id: number,
  status: MoneyRequisitionStatus
): Promise<unknown> => {
  const res = await api.patch(`${BASE}/${id}/status?status=${status}`);
  return res.data;
};
