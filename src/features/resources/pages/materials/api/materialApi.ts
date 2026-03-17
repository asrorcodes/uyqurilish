import { api } from "@/shared/lib/axios";
import type { MaterialResponse, MaterialItem } from "../types/material";
import type {
  MaterialCreateRequest,
  MaterialUpdateRequest,
} from "../types/material";

// Re-export types for convenience
export type { MaterialCreateRequest, MaterialUpdateRequest };

// ======================================
// MATERIALS API
// ======================================

export interface MaterialsParams {
  page?: number;
  size?: number;
  search?: string;
  type?: "MATERIAL";
  workCategoryId?: string[];
  sourceId?: string[];
  unitId?: string[];
  sorts?: Array<{ field: string; direction: "asc" | "desc" }>;
}

// GET - Barcha materiallarni olish
export const materialsGet = async (
  params: MaterialsParams,
  signal?: AbortSignal,
): Promise<MaterialResponse> => {
  const query = new URLSearchParams();

  query.append("page", String(params.page || 0));
  query.append("size", String(params.size || 100));
  query.append("type", "MATERIAL");

  if (params.search && params.search.trim() !== "")
    query.append("search", params.search);

  if (params.workCategoryId && params.workCategoryId.length > 0) {
    params.workCategoryId.forEach((id) => {
      if (id && id !== "all") query.append("workCategoryId", id);
    });
  }

  if (params.sourceId && params.sourceId.length > 0) {
    params.sourceId.forEach((id) => {
      if (id && id !== "all") query.append("sourceId", id);
    });
  }

  if (params.unitId && params.unitId.length > 0) {
    params.unitId.forEach((id) => {
      if (id && id !== "all") query.append("unitId", id);
    });
  }

  // Sort parameters
  if (params.sorts && params.sorts.length > 0) {
    params.sorts.forEach((sort) => {
      query.append("sort", `${sort.field},${sort.direction}`);
    });
  }

  const res = await api.get<MaterialResponse>(
    `/resources/all?${query.toString()}`,
    { signal },
  );
  return res.data;
};

// POST - Yangi material qo'shish
export const materialCreate = async (
  data: MaterialCreateRequest,
): Promise<MaterialItem> => {
  const res = await api.post<MaterialItem>("/resources/types", data);
  return res.data;
};

// PUT - Materialni tahrirlash
export const materialUpdate = async (
  id: number,
  data: MaterialUpdateRequest,
): Promise<MaterialItem> => {
  const res = await api.put<MaterialItem>(`/resources/types/${id}`, data);
  return res.data;
};

// DELETE - Materialni o'chirish
export const materialDelete = async (id: number): Promise<void> => {
  await api.delete(`/resources/types/${id}`);
};

export const requestMaterials = async (size: number = 10) => {
  const res = await api.get(
    `/requisitions?page=0&size=${size}&type=REQUEST_MATERIAL`,
  );
  return res.data;
};
