import { api } from "@/shared/lib/axios";
import type {
  WorkCategoryResponse,
  WorkCategoryItem,
  WorkCategoryCreateRequest,
  WorkCategoryUpdateRequest,
} from "../types/workCategory";

// ======================================
// WORK CATEGORIES API
// ======================================

export interface WorkCategoriesParams {
  page?: number;
  size?: number;
  search?: string;
  sorts?: Array<{ field: string; direction: 'asc' | 'desc' }>; // Sort parameters
}

// GET - Barcha ish bo'limlarini olish
export const workCategoriesGet = async (
  params: WorkCategoriesParams
): Promise<WorkCategoryResponse> => {
  const query = new URLSearchParams();

  query.append("page", String(params.page || 0));
  query.append("size", String(params.size || 1000));
  
  if (params.search) {
    query.append("search", params.search);
  }

  // Add sort parameters
  if (params.sorts && params.sorts.length > 0) {
    params.sorts.forEach((sort) => {
      query.append("sort", `${sort.field},${sort.direction}`);
    });
  }

  const res = await api.get<WorkCategoryResponse>(
    `/works/categories?${query.toString()}`
  );
  return res.data;
};

// POST - Yangi ish bo'limi qo'shish
export const workCategoryCreate = async (
  data: WorkCategoryCreateRequest
): Promise<WorkCategoryItem> => {
  const res = await api.post<WorkCategoryItem>("/works/categories", data);
  return res.data;
};

// PUT - Ish bo'limini tahrirlash
export const workCategoryUpdate = async (
  id: number,
  data: WorkCategoryUpdateRequest
): Promise<WorkCategoryItem> => {
  const res = await api.put<WorkCategoryItem>(`/works/categories/${id}`, data);
  return res.data;
};

// DELETE - Ish bo'limini o'chirish
export const workCategoryDelete = async (id: number): Promise<void> => {
  await api.delete(`/works/categories/${id}`);
};

