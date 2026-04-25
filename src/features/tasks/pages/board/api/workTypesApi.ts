import { api } from "@/shared/lib/axios";

export interface WorkType {
  id: number;
  name: string;
  code: string;
  category: string;
  category_id: number;
  unit: string;
  unitCode: string;
  unit_id: number;
  createdAt: string;
  updatedAt: string;
}

export const getWorkTypes = async (params?: {
  page?: number;
  size?: number;
  search?: string;
}) => {
  const response = await api.get<{
    data: WorkType[];
    metadata: { page: number; size: number; total: number };
  }>("/resources/types", {
    params: {
      type: "WORK",
      page: params?.page ?? 0,
      size: params?.size ?? 100,
      search: params?.search,
    },
  });
  return response.data;
};

export const getWorkCategoryTypes = async (params?: {
  categoryId?: number;
  search?: string;
  page?: number;
  size?: number;
}) => {
  const response = await api.get<{
    data: WorkType[];
    metadata: { page: number; size: number; total: number };
  }>("/works/categories/types", {
    params: {
      categoryId: params?.categoryId,
      search: params?.search,
      page: params?.page ?? 0,
      size: params?.size ?? 1000,
    },
  });
  return response.data;
};
