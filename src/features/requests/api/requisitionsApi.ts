import { api } from '@/shared/lib/axios';

// ======================================
// REQUISITIONS COUNTS API
// ======================================

export interface RequisitionCountItem {
  status: string;
  count: number;
}

export interface RequisitionsCountsResponse {
  data: RequisitionCountItem[];
  message: string | null;
  statusCode: number;
  metadata: Record<string, unknown>;
}

// GET - Requisitions counts olish
export const getRequisitionsCounts = async (
  type?:
    | 'WORK'
    | 'REQUEST_MATERIAL'
    | 'REQUEST_MATERIAL_WAREHOUSE'
    | 'REQUEST_MONEY'
): Promise<RequisitionsCountsResponse> => {
  const query = new URLSearchParams();
  if (type) {
    query.append('type', type);
  }
  const url = `/requisitions/counts${
    query.toString() ? `?${query.toString()}` : ''
  }`;
  const res = await api.get<RequisitionsCountsResponse>(url);
  return res.data;
};
