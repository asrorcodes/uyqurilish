import { api } from "@/shared/lib/axios";
import type {
  MoneyRequestCreateRequest,
  MoneyRequestUpdateRequest,
  MoneyRequestResponse,
} from "../types";

// ======================================
// REQUEST MONEY API
// ======================================

export interface MoneyRequestsParams {
  page?: number;
  size?: number;
  type?: string;
  search?: string;
  status?: string;
}

// GET - Barcha money requestlarni olish
export const getMoneyRequests = async (params: MoneyRequestsParams): Promise<MoneyRequestResponse> => {
  const query = new URLSearchParams();
  
  query.append("page", String(params.page || 0));
  query.append("size", String(params.size || 20));
  if (params.type) {
    query.append("type", params.type);
  }
  if (params.search) {
    query.append("search", params.search);
  }
  if (params.status) {
    query.append("status", params.status);
  }
  
  const res = await api.get<MoneyRequestResponse>(`/requisitions?${query.toString()}`);
  return res.data;
};

// POST - Yangi money request yaratish
export const createMoneyRequest = async (data: MoneyRequestCreateRequest) => {
  const res = await api.post("/requisitions", data);
  return res.data;
};

// PUT - Money request yangilash
export const updateMoneyRequest = async (
  id: number,
  requisitionId: number,
  data: MoneyRequestUpdateRequest
) => {
  const params = new URLSearchParams({
    id: String(id),
    amount: String(data.amount),
    moneyTypeId: String(data.moneyTypeId),
    price: "0",
    sourceId: String(id), // Use id instead of sourceId from API
    requisitionId: String(requisitionId),
  });

  const res = await api.put(`/requisitions/resources?${params.toString()}`);
  return res.data;
};

// DELETE - Money request o'chirish
export const deleteMoneyRequest = async (requisitionId: number, requestMoneyId: number) => {
  const res = await api.delete(`/requisitions/${requisitionId}?requestMoneyId=${requestMoneyId}`);
  return res.data;
};

// POST - Accountant pay requisition (Берилди)
export interface PayRequestPayload {
  amount: number;
  sourceId: number;
  tagsRequest?: { name: string }[];
  requestMoneyId: number;
}

export const payRequisition = async (
  requisitionId: number,
  payload: PayRequestPayload
) => {
  const res = await api.post(`/accountant/requisitions/${requisitionId}/pay`, payload);
  return res.data;
};

// PATCH - Update requisition status
export const updateRequisitionStatus = async (
  requisitionId: number,
  status: string
) => {
  const res = await api.patch(`/requisitions/moneys/requests/${requisitionId}/status?status=${status}`);
  return res.data;
};

// GET - Request money details
export interface RequestMoneyDetailWork {
  id: number;
  username: string;
  phoneNumber: string;
  workType: string;
  totalAmount: number;
  madeAmount: number;
  restAmount: number;
  requestAmount: number;
  moneyType: string;
}

export interface RequestMoneyDetailResponse {
  data: {
    works: RequestMoneyDetailWork[];
  };
  message: string | null;
  statusCode: number;
  metadata: any;
}

export const getRequestMoneyDetails = async (
  requestMoneyId: number
): Promise<RequestMoneyDetailResponse> => {
  const res = await api.get<RequestMoneyDetailResponse>(
    `/accountant/requisitions/request-moneys/${requestMoneyId}`
  );
  return res.data;
};

// POST - Accountant pay by works from details modal
export interface RequestMoneyPayItem {
  amount: number;
  sourceId: number;
}

export const payRequestMoneyDetails = async (
  requestMoneyId: number,
  items: RequestMoneyPayItem[]
) => {
  const res = await api.post(
    `/accountant/requisitions/request-moneys/${requestMoneyId}/pay`,
    items
  );
  return res.data;
};