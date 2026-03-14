import { api } from "@/shared/lib/axios";
import type {
  WorkTypeResponse,
  WorkTypeItem,
  UnitsResponse,
  CategoriesResponse,
} from "../types/workType";
import type {
  WorkTypeCreateRequest,
  WorkTypeUpdateRequest,
} from "../types/workType";

// Re-export types for convenience
export type { WorkTypeCreateRequest, WorkTypeUpdateRequest };

// ======================================
// WORK TYPES API
// ======================================

export interface WorkTypesParams {
  page?: number;
  size?: number;
  type?: "WORK" | "MATERIAL" | "EQUIPMENT";
  categoryId?: number;
  unitIds?: number[];
  search?: string;
  sorts?: Array<{ field: string; direction: "asc" | "desc" }>; // Sort parameters
}

// GET - Barcha ish turlarini olish
export const workTypesGet = async (
  params: WorkTypesParams,
): Promise<WorkTypeResponse> => {
  const query = new URLSearchParams();

  query.append("page", String(params.page || 0));
  query.append("size", String(params.size || 10));
  query.append("type", params.type || "WORK");

  if (params.categoryId) {
    query.append("workCategoryId", String(params.categoryId));
  }

  if (params.unitIds && params.unitIds.length > 0) {
    params.unitIds.forEach((id) => {
      query.append("unitId", String(id));
    });
  }

  if (params.search) {
    query.append("search", params.search);
  }

  // Add sort parameters
  if (params.sorts && params.sorts.length > 0) {
    params.sorts.forEach((sort) => {
      query.append("sort", `${sort.field},${sort.direction}`);
    });
  }

  const res = await api.get<WorkTypeResponse>(
    `/resources/types?${query.toString()}`,
  );
  return res.data;
};

// POST - Yangi ish turi qo'shish
export const workTypeCreate = async (
  data: WorkTypeCreateRequest,
): Promise<WorkTypeItem> => {
  const res = await api.post<WorkTypeItem>("/resources/types", data);
  return res.data;
};

// PUT - Ish turini tahrirlash
export const workTypeUpdate = async (
  id: number,
  data: WorkTypeUpdateRequest,
): Promise<WorkTypeItem> => {
  const res = await api.put<WorkTypeItem>(`/resources/types/${id}`, data);
  return res.data;
};

// DELETE - Ish turini o'chirish
export const workTypeDelete = async (id: number): Promise<void> => {
  await api.delete(`/resources/types/${id}`);
};

// ======================================
// UNITS API
// ======================================

export const getUnits = async (size: number = 10): Promise<UnitsResponse> => {
  const res = await api.get<UnitsResponse>(
    `/resources/units?page=0&size=${size}`,
  );
  return res.data;
};

// ======================================
// CATEGORIES API
// ======================================

export const getCategories = async (
  size: number = 10,
): Promise<CategoriesResponse> => {
  const res = await api.get<CategoriesResponse>(
    `/works/categories?page=0&size=${size}`,
  );
  return res.data;
};
