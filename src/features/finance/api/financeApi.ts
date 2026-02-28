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
  sorts?: Array<{ field: string; direction: "asc" | "desc" }>;
}

/**
 * User role'ga qarab endpoint'ni aniqlaydi
 * ADMIN va ACCOUNTANT bo'lsa: /accountant/transactions
 * Boshqa role'lar bo'lsa: /transactions
 */
const getTransactionsEndpoint = (): string => {
  const role = localStorage.getItem("role");
  const normalizedRole = role?.toUpperCase();

  if (normalizedRole === "ADMIN" || normalizedRole === "ACCOUNTANT") {
    return "/accountant/transactions";
  }

  return "/transactions";
};

// GET - Barcha transactionlarni olish (filterlash bilan)
export const transactionsGet = async (
  params: TransactionsParams,
): Promise<TransactionResponse> => {
  const query = new URLSearchParams();

  query.append("page", String(params.page || 0));
  query.append("size", String(params.size || 20));

  if (params.search && params.search.trim() !== "")
    query.append("search", params.search);
  if (params.type) query.append("type", params.type);
  if (params.moneyTypeId)
    query.append("moneyTypeId", String(params.moneyTypeId));
  if (params.buildingId) query.append("buildingId", String(params.buildingId));
  if (params.userId) query.append("userId", String(params.userId));
  if (params.status) query.append("status", params.status);
  if (params.from) query.append("from", params.from);
  if (params.to) query.append("to", params.to);

  // Sort parameters
  if (params.sorts && params.sorts.length > 0) {
    params.sorts.forEach((sort) => {
      query.append("sort", `${sort.field},${sort.direction}`);
    });
  }

  const endpoint = getTransactionsEndpoint();
  const res = await api.get<TransactionResponse>(
    `${endpoint}?${query.toString()}`,
  );
  return res.data;
};

// POST response type
interface TransactionSingleResponse {
  data: TransactionItem;
  message: string | null;
  statusCode: number;
  metadata: null;
}

// POST - Yangi transaction qo'shish
export const transactionCreate = async (
  data: TransactionCreateRequest,
): Promise<TransactionItem> => {
  const endpoint = getTransactionsEndpoint();
  const res = await api.post<TransactionSingleResponse>(endpoint, data);
  return res.data.data;
};

// PUT - Transaction ni tahrirlash
export const transactionUpdate = async (
  id: number,
  data: TransactionUpdateRequest,
): Promise<TransactionItem> => {
  const endpoint = getTransactionsEndpoint();
  const res = await api.put<TransactionSingleResponse>(
    `${endpoint}/${id}`,
    data,
  );
  return res.data.data;
};

// DELETE - Transaction ni o'chirish
export const transactionDelete = async (id: number): Promise<void> => {
  const endpoint = getTransactionsEndpoint();
  await api.delete(`${endpoint}/${id}`);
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

// POST - Fayl yuklash
export const uploadDocument = async (id: number, file: File): Promise<void> => {
  const formData = new FormData();
  formData.append("documents", file);

  await api.post(`/files/${id}/documents?type=TRANSACTION`, formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });
};

// ======================================
// BALANCES API
// ======================================

export interface BuildingBalanceItem {
  id: number;
  code: string;
  amount: number;
}

export interface BuildingBalance {
  id: number;
  name: string;
  balanceItems: BuildingBalanceItem[];
}

export const getBuildingBalances = async (
  id: number,
): Promise<BuildingBalance> => {
  const res = await api.get(`/accountants/buildings/${id}/balances`);
  return res.data.data;
};

// ======================================
// CURRENCY EXCHANGE API
// ======================================

export interface CurrencyExchangeRequest {
  fromMoneyTypeId: number;
  toMoneyTypeId: number;
  amount: number;
  toAmount: number;
  buildingId: number;
}

// POST - Valyuta konvertatsiyasi
export const currencyExchange = async (
  data: CurrencyExchangeRequest,
): Promise<void> => {
  await api.post("/accountant/transactions/exchanges", data);
};
