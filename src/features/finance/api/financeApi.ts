import { api } from "@/shared/lib/axios";
import type {
  TransactionResponse,
  TransactionItem,
  TransactionCreateRequest,
  TransactionUpdateRequest,
  TagItem,
} from "../types/index";

// ======================================
// TRANSACTIONS API
// ======================================

export interface TransactionsParams {
  page?: number;
  size?: number;
  search?: string;
  type?: "INCOME" | "EXPENSE" | null;
  moneyTypeId?: number | null;
  buildingId?: number | null;
  userId?: number | null;
  status?: "ACCEPTED" | "PENDING" | "REJECTED" | null;
  from?: string | null;
  to?: string | null;
}

// GET - Barcha transactionlarni olish (filterlash bilan)
export const transactionsGet = async (
  params: TransactionsParams
): Promise<TransactionResponse> => {
  const query = new URLSearchParams();

  query.append("page", String(params.page || 0));
  query.append("size", String(params.size || 20));

  if (params.search && params.search.trim() !== "")
    query.append("search", params.search);
  if (params.type) query.append("type", params.type);
  if (params.moneyTypeId) query.append("moneyTypeId", String(params.moneyTypeId));
  if (params.buildingId) query.append("buildingId", String(params.buildingId));
  if (params.userId) query.append("userId", String(params.userId));
  if (params.status) query.append("status", params.status);
  if (params.from) query.append("from", params.from);
  if (params.to) query.append("to", params.to);

  const res = await api.get<TransactionResponse>(
    `/accountant/transactions?${query.toString()}`
  );
  return res.data;
};

// POST - Yangi transaction qo'shish
export const transactionCreate = async (
  data: TransactionCreateRequest
): Promise<TransactionItem> => {
  const res = await api.post<TransactionItem>("/accountant/transactions", data);
  return res.data;
};

// PUT - Transaction ni tahrirlash
export const transactionUpdate = async (
  id: number,
  data: TransactionUpdateRequest
): Promise<TransactionItem> => {
  const res = await api.put<TransactionItem>(`/accountant/transactions/${id}`, data);
  return res.data;
};

// DELETE - Transaction ni o'chirish
export const transactionDelete = async (id: number): Promise<void> => {
  await api.delete(`/accountant/transactions/${id}`);
};

// ======================================
// TAGS API
// ======================================

export interface TagsResponse {
  data: TagItem[];
  message: string | null;
  statusCode: number;
  metadata: null;
}

// GET - Barcha taglarni olish
export const tagsGet = async (): Promise<TagsResponse> => {
  const res = await api.get<TagsResponse>("/me/tags");
  return res.data;
};

// ======================================
// FILE UPLOAD API
// ======================================

// POST - Fayl yuklash
export const uploadDocument = async (
  id: number,
  file: File
): Promise<void> => {
  const formData = new FormData();
  formData.append("documents", file);
  
  await api.post(
    `/files/${id}/documents?type=TRANSACTION`,
    formData,
    {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    }
  );
};

