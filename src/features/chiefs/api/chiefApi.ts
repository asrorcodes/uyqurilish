import { api } from "@/shared/lib/axios";
import type {
  ChiefItem,
  ChiefCreateRequest,
  ChiefUpdateRequest,
  MoneyTypeItem,
  ChiefsListResponse,
  HistoryItem,
  ChiefWorksResponse,
  ChiefInstrumentsResponse,
  WorkTransaction,
  SalariesApiResponse,
} from "../types/index";

// ======================================
// CHIEFS API
// ======================================

export interface ChiefsParams {
  page?: number;
  size?: number;
  search?: string;
  buildingId?: number[] | null;
  job?: string[] | null;
  sorts?: Array<{ field: string; direction: "asc" | "desc" }>;
  start?: string;
  end?: string;
}

interface ChiefsApiResponse {
  data: ChiefsListResponse;
  message: string | null;
  statusCode: number;
  metadata: any;
}

// GET - Barcha birgadorlarni olish (yangi /chiefs endpoint)
export const chiefsGet = async (
  params: ChiefsParams,
): Promise<ChiefsApiResponse> => {
  const query = new URLSearchParams();

  query.append("page", String(params.page ?? 0));
  query.append("size", String(params.size ?? 100));

  if (params.search?.trim()) query.append("search", params.search);
  if (params.start) query.append("start", params.start);
  if (params.end) query.append("end", params.end);
  if (params.buildingId?.length) {
    params.buildingId.forEach((id) => query.append("buildingIds", String(id)));
  }
  if (params.job?.length) {
    params.job.forEach((j) => query.append("job", j));
  }
  if (params.sorts?.length) {
    params.sorts.forEach((sort) => {
      query.append("sort", `${sort.field},${sort.direction}`);
    });
  }

  const res = await api.get<ChiefsApiResponse>(`/chiefs?${query.toString()}`);
  return res.data;
};

// GET - Mavjud job (kasb) ro'yxatini olish
export const getChiefJobs = async (): Promise<string[]> => {
  const res = await api.get<{ data: string[] }>("/chiefs/jobs");
  return res.data.data ?? [];
};

// ======================================
// SALARIES API
// ======================================

export interface ChiefsSalariesParams {
  buildingId: number;
  search?: string;
  year?: number;
  page?: number;
  size?: number;
}

export const chiefsSalariesGet = async (
  params: ChiefsSalariesParams,
): Promise<SalariesApiResponse> => {
  const query = new URLSearchParams();
  query.append("buildingId", String(params.buildingId));
  query.append("page", String(params.page ?? 0));
  query.append("size", String(params.size ?? 100));
  if (params.search?.trim()) query.append("search", params.search);
  if (params.year) query.append("year", String(params.year));
  const res = await api.get<SalariesApiResponse>(
    `/chiefs/salaries?${query.toString()}`,
  );
  return res.data;
};

// API response uchun umumiy tip
interface ApiResponse<T> {
  data: T;
  message: string | null;
  statusCode: number;
  metadata: any;
}

// getOneChief funksiyasini o'zgartirish
export const getOneChief = async (id: number): Promise<ChiefItem> => {
  const res = await api.get<ApiResponse<ChiefItem>>(`/hr/staffs/${id}`);
  return res.data.data;
};

export const getHistory = async (id: number): Promise<HistoryItem> => {
  const res = await api.get<ApiResponse<HistoryItem>>(
    `/reports/chiefs/${id}/histories`,
  );
  return res.data.data;
};

export interface ChiefWorksParams {
  search?: string;
  buildingIds?: number[];
  page?: number;
  size?: number;
}

interface ChiefWorksApiResponse {
  data: ChiefWorksResponse;
  metadata: any;
}

export const getChiefWorks = async (
  id: number,
  params?: ChiefWorksParams,
): Promise<ChiefWorksApiResponse> => {
  const query = new URLSearchParams();
  query.append("page", String(params?.page ?? 0));
  query.append("size", String(params?.size ?? 200));
  if (params?.search?.trim()) query.append("search", params.search);
  if (params?.buildingIds?.length) {
    params.buildingIds.forEach((bId) =>
      query.append("buildingIds", String(bId)),
    );
  }
  const res = await api.get<ChiefWorksApiResponse>(
    `/chiefs/${id}/works?${query.toString()}`,
  );
  return res.data;
};

// GET - Birgadir instrumentlari (yangi endpoint)
interface ChiefInstrumentsApiResponse {
  data: ChiefInstrumentsResponse;
  metadata: any;
}

export const getChiefInstruments = async (
  id: number,
  params?: ChiefWorksParams,
): Promise<ChiefInstrumentsApiResponse> => {
  const query = new URLSearchParams();
  query.append("page", String(params?.page ?? 0));
  query.append("size", String(params?.size ?? 200));
  if (params?.search?.trim()) query.append("search", params.search);
  if (params?.buildingIds?.length) {
    params.buildingIds.forEach((bId) =>
      query.append("buildingIds", String(bId)),
    );
  }
  const res = await api.get<ChiefInstrumentsApiResponse>(
    `/chiefs/${id}/instruments?${query.toString()}`,
  );
  return res.data;
};

// GET - Ish bo'yicha to'lovlar tarixi
export const getWorkTransactions = async (
  workId: number,
): Promise<WorkTransaction[]> => {
  const res = await api.get<{ data: WorkTransaction[] }>(
    `/chiefs/works/${workId}/transactions`,
  );
  return res.data.data ?? [];
};

// POST - Yangi birgador qo'shish
export const chiefCreate = async (
  data: ChiefCreateRequest,
): Promise<ChiefItem> => {
  const res = await api.post<ChiefItem>("/hr/staffs", data);
  return res.data;
};

// PUT - Birgadorni tahrirlash
export const chiefUpdate = async (
  id: number,
  data: ChiefUpdateRequest,
): Promise<ChiefItem> => {
  const res = await api.put<ChiefItem>(`/hr/staffs/${id}`, data);
  return res.data;
};

// DELETE - Birgadorni o'chirish
export const chiefDelete = async (id: number): Promise<void> => {
  await api.delete(`/chiefs/${id}`);
};

// ======================================
// MONEY TYPES API (Reuse from workplan)
// ======================================

export interface MoneyTypesResponse {
  data: MoneyTypeItem[];
  message: string | null;
  statusCode: number;
  metadata: null;
}

export const getMoneyTypes = async (): Promise<MoneyTypesResponse> => {
  const res = await api.get<MoneyTypesResponse>("/moneys/types");
  return res.data;
};

// ======================================
// ROLES API
// ======================================

export interface RoleResponse {
  data: Array<{ id: string; name: string }>;
  message: string | null;
  statusCode: number;
}

export const getRoles = async (): Promise<RoleResponse> => {
  const res = await api.get<RoleResponse>("/hr/staffs/roles");
  return res.data;
};
