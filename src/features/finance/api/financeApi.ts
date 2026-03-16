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
  moneyTypeIds?: number[];
  buildingIds?: number[];
  userId?: number | null;
  status?: "ACCEPTED" | "PENDING" | "REJECTED" | null;
  from?: string | null;
  to?: string | null;
  tagIds?: number[];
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
  if (params.moneyTypeIds && params.moneyTypeIds.length > 0) {
    params.moneyTypeIds.forEach((id) => {
      query.append("moneyTypeId", String(id));
    });
  }
  if (params.buildingIds && params.buildingIds.length > 0) {
    params.buildingIds.forEach((id) => {
      query.append("buildingId", String(id));
    });
  }
  if (params.userId) query.append("userId", String(params.userId));
  if (params.status) query.append("status", params.status);
  if (params.from) query.append("from", params.from);
  if (params.to) query.append("to", params.to);
  if (params.tagIds && params.tagIds.length > 0) {
    params.tagIds.forEach((id) => {
      query.append("tagsId", String(id));
    });
  }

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

export interface TransactionSourcesResponse {
  data: string[];
  message: string | null;
  statusCode: number;
  metadata: null;
}

// GET - Barcha manbalarni olish
export const transactionsSourcesGet =
  async (): Promise<TransactionSourcesResponse> => {
    const endpoint = getTransactionsEndpoint() + "/sources";
    const res = await api.get<TransactionSourcesResponse>(endpoint);
    return res.data;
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

// ======================================
// EXCEL IMPORT API
// ======================================

export interface ExcelImportReadResponse {
  data: {
    token: string;
    cells: any[][];
  };
  message: string | null;
  statusCode: number;
  metadata: any;
  time: string;
}

// POST - Excel faylni o'qish
export const readExcelFile = async (
  file: File,
): Promise<ExcelImportReadResponse> => {
  const formData = new FormData();
  formData.append("file", file);

  const res = await api.post<ExcelImportReadResponse>(
    "/accountant/transactions/excels/reads",
    formData,
    {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    },
  );
  return res.data;
};

// POST - Excel ma'lumotlarini tasdiqlash
export const confirmExcelImport = async (
  token: string,
  sourceId: number,
): Promise<any> => {
  const res = await api.post("/accountant/transactions/excel/confirm", {
    token,
    sourceId,
  });
  return res.data;
};
// POST - Excel faylni yuklab olish
export const transactionsExportExcel = async (
  params: TransactionsParams,
  fileName: string = "transactions.xlsx",
): Promise<void> => {
  const query = new URLSearchParams();

  if (params.search && params.search.trim() !== "")
    query.append("search", params.search);
  if (params.type) query.append("type", params.type);
  if (params.moneyTypeIds && params.moneyTypeIds.length > 0) {
    params.moneyTypeIds.forEach((id) => {
      query.append("moneyTypeId", String(id));
    });
  }
  if (params.buildingIds && params.buildingIds.length > 0) {
    params.buildingIds.forEach((id) => {
      query.append("buildingId", String(id));
    });
  }
  if (params.userId) query.append("userId", String(params.userId));
  if (params.status) query.append("status", params.status);
  if (params.from) query.append("from", params.from);
  if (params.to) query.append("to", params.to);
  if (params.tagIds && params.tagIds.length > 0) {
    params.tagIds.forEach((id) => {
      query.append("tagsId", String(id));
    });
  }
  query.append("fileName", fileName);

  const res = await api.post(
    `/accountant/transactions/excel?${query.toString()}`,
    {},
    {
      responseType: "blob",
    },
  );

  // Faylni yuklab olish
  const url = window.URL.createObjectURL(new Blob([res.data]));
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", fileName);
  document.body.appendChild(link);
  link.click();
  link.remove();
};
