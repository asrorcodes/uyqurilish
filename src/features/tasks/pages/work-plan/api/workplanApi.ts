import { api } from "@/shared/lib/axios";
import type { WorkResponse, WorkItem, ResourceItem, ResourceResponse } from "../types/workPlan";

// ======================================
// WORKS REQUIRED API
// ======================================

// GET - Barcha ishlarni olish (filterlash bilan)
export interface WorksRequiredParams {
  page?: number;
  size?: number;
  buildingId?: number | null;
  buildingSectionId?: number | null;
  workCategoryId?: number | null;
  status?: string | null;
  searchText?: string;
}

export const worksRequiredGet = async (
  params: WorksRequiredParams
): Promise<WorkResponse> => {
  const query = new URLSearchParams();

  query.append("page", String(params.page || 0));
  query.append("size", String(params.size || 10));

  if (params.buildingId) query.append("buildingId", String(params.buildingId));
  if (params.buildingSectionId)
    query.append("buildingSectionId", String(params.buildingSectionId));
  if (params.workCategoryId)
    query.append("workCategoryId", String(params.workCategoryId));
  if (params.status) query.append("status", params.status);
  if (params.searchText && params.searchText.trim() !== "")
    query.append("searchText", params.searchText);

  const res = await api.get<WorkResponse>(
    `/pto/works/required?${query.toString()}`
  );
  return res.data;
};

// POST - Yangi ish qo'shish
export interface WorkCreateRequest {
  categoryName: string;
  workCode: string;
  workTypeName: string;
  workTypeUnit: string;
  amount: number;
  unitPrice: number;
  moneyTypeId?: number | null;
  status: string;
  buildingSectionId: number;
  start: string;
  end: string;
  comment?: string | null;
}

export const worksRequiredCreate = async (
  data: WorkCreateRequest
): Promise<WorkItem> => {
  const res = await api.post<WorkItem>("/pto/works/required", data);
  return res.data;
};

// PUT - Ishni tahrirlash
export interface WorkUpdateRequest {
  categoryName: string;
  workCode: string;
  workTypeName: string;
  workTypeUnit: string;
  amount: number;
  unitPrice: number;
  moneyTypeId?: number | null;
  status: string;
  buildingSectionId: number;
  start: string;
  end: string;
  comment?: string | null;
}

export const worksRequiredUpdate = async (
  id: number,
  data: WorkUpdateRequest
): Promise<WorkItem> => {
  const res = await api.put<WorkItem>(`/pto/works/required/${id}`, data);
  return res.data;
};

// DELETE - Ishni o'chirish
export const worksRequiredDelete = async (id: number): Promise<void> => {
  await api.delete(`/pto/works/required/${id}`);
};

// YANGI: Resources API
export interface ResourceCreateRequest {
  type: string;
  resourceCode: string;
  resourceName: string;
  unit: string;
  amount: number;
  unitPrice: number;
  moneyTypeId: number;
  requiredWorkId: number;
}

export interface ResourceUpdateRequest {
  type: string;
  resourceCode: string;
  resourceName: string;
  unit: string;
  amount: number;
  unitPrice: number;
  moneyTypeId: number;
  requiredWorkId: number;
}

export const getRequiredResources = async (
  requiredWorkId: number,
  page: number = 0,
  size: number = 100
): Promise<ResourceResponse> => {
  const res = await api.get<ResourceResponse>(
    `/pto/works/required/resources?requiredWorkId=${requiredWorkId}&page=${page}&size=${size}`
  );
  return res.data;
};

export const createResource = async (
  data: ResourceCreateRequest
): Promise<ResourceItem> => {
  const res = await api.post<ResourceItem>("/pto/works/required/resources", data);
  return res.data;
};

export const updateResource = async (
  id: number,
  data: ResourceUpdateRequest
): Promise<ResourceItem> => {
  const res = await api.put<ResourceItem>(`/pto/works/required/resources/${id}`, data);
  return res.data;
};

export const deleteResource = async (id: number): Promise<void> => {
  await api.delete(`/pto/works/required/resources/${id}`);
};

// ======================================
// WORK TYPE UNITS API
// ======================================

export interface UnitItem {
  id: number;
  name: string;
  code: string;
  unitType: string;
  createdAt: string;
  updatedAt: string;
}

export interface UnitResponse {
  data: UnitItem[];
  message: string | null;
  statusCode: number;
  metadata: {
    page: number;
    size: number;
    total: number;
  };
}

export const getWorkTypeUnits = async (): Promise<UnitResponse> => {
  const res = await api.get<UnitResponse>(
    "/resources/units?page=0&size=100&unitType=WORK"
  );
  return res.data;
};

// ======================================
// MONEY TYPES API
// ======================================

export interface MoneyTypeItem {
  id: number;
  name: string;
  code: string;
}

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




// Brigadirlar API 

export const getBrigadirs = async (requiredWorkId?: number)=> {
  let url = "/me/staffs?role=CHIEF";
  if (requiredWorkId) {
    url += `&requiredWorkId=${requiredWorkId}`;
  }
  const res = await api.get(url);
  return res.data;
}