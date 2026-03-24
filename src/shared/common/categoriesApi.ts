import { api } from "@/shared/lib/axios";
import type {
  WorkCategoryCreateRequest,
  WorkCategoryItem,
  WorkCategoryResponse,
  WorkCategoryUpdateRequest,
} from "@/types/categories";
export type {
  WorkCategoryCreateRequest,
  WorkCategoryItem,
  WorkCategoryResponse,
  WorkCategoryUpdateRequest,
} from "@/types/categories";

export interface WorkCategoriesQueryParams {
  page?: number;
  size?: number;
  search?: string;
  sorts?: Array<{ field: string; direction: "asc" | "desc" }>;
}

export const getWorkCategories = async (
  params: WorkCategoriesQueryParams = {},
): Promise<WorkCategoryResponse> => {
  const query = new URLSearchParams();
  query.append("page", String(params.page ?? 0));
  query.append("size", "10");

  if (params.search) {
    query.append("search", params.search);
  }

  if (params.sorts?.length) {
    params.sorts.forEach((sort) => {
      query.append("sort", `${sort.field},${sort.direction}`);
    });
  }

  const res = await api.get<WorkCategoryResponse>(
    `/works/categories?${query.toString()}`,
  );
  return res.data;
};

export const createWorkCategory = async (
  data: WorkCategoryCreateRequest,
): Promise<WorkCategoryItem> => {
  const res = await api.post<WorkCategoryItem>("/works/categories", data);
  return res.data;
};

export const updateWorkCategory = async (
  id: number,
  data: WorkCategoryUpdateRequest,
): Promise<WorkCategoryItem> => {
  const res = await api.put<WorkCategoryItem>(`/works/categories/${id}`, data);
  return res.data;
};

export const deleteWorkCategory = async (id: number): Promise<void> => {
  await api.delete(`/works/categories/${id}`);
};

export const categories = async (size: number = 10): Promise<WorkCategoryResponse> =>
  getWorkCategories({ page: 0, size });