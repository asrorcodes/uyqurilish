import { api } from "@/shared/lib/axios";
import type {
  TechniqueResponse,
  TechniqueItem,
  TechniqueCreateRequest,
  TechniqueUpdateRequest,
} from "../types/techniqueTypes";

export interface TechniquesParams {
  page?: number;
  size?: number;
  search?: string;
  type?: "TECHNIQUE";
  workCategoryId?: number;
  categoryId?: number;
  buildingId?: number;
  unitId?: number;
  sorts?: Array<{ field: string; direction: 'asc' | 'desc' }>;
}

export const techniquesGet = async (
  params: TechniquesParams
): Promise<TechniqueResponse> => {
  const query = new URLSearchParams();

  query.append("page", String(params.page || 0));
  query.append("size", String(params.size || 10));
  query.append("type", "TECHNIQUE");

  if (params.search && params.search.trim() !== "")
    query.append("search", params.search);
  if (params.workCategoryId)
    query.append("workCategoryId", String(params.workCategoryId));
  if (params.categoryId)
    query.append("categoryId", String(params.categoryId));
  if (params.buildingId)
    query.append("buildingId", String(params.buildingId));
  if (params.unitId)
    query.append("unitId", String(params.unitId));
  
  // Sort parameters
  if (params.sorts && params.sorts.length > 0) {
    params.sorts.forEach((sort) => {
      query.append("sort", `${sort.field},${sort.direction}`);
    });
  }

  const res = await api.get<TechniqueResponse>(
    `/resources/all?${query.toString()}`
  );
  return res.data;
};

export const techniqueCreate = async (
  data: TechniqueCreateRequest
): Promise<TechniqueItem> => {
  const res = await api.post<TechniqueItem>("/resources/types", data);
  return res.data;
};

export const techniqueUpdate = async (
  id: number,
  data: TechniqueUpdateRequest
): Promise<TechniqueItem> => {
  const res = await api.put<TechniqueItem>(`/resources/types/${id}`, data);
  return res.data;
};

export const techniqueDelete = async (id: number): Promise<void> => {
  await api.delete(`/resources/types/${id}`);
};


