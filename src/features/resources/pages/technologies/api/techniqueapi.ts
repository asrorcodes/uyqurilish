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
  workCategoryId?: string[];
  buildingId?: string[];
  unitId?: string[];
  sorts?: Array<{ field: string; direction: "asc" | "desc" }>;
}

export const techniquesGet = async (
  params: TechniquesParams,
): Promise<TechniqueResponse> => {
  const query = new URLSearchParams();

  query.append("page", String(params.page || 0));
  query.append("size", String(params.size || 10));
  query.append("type", "TECHNIQUE");

  if (params.search && params.search.trim() !== "")
    query.append("search", params.search);

  if (params.workCategoryId && params.workCategoryId.length > 0) {
    params.workCategoryId.forEach((id) => {
      if (id && id !== "all") query.append("workCategoryId", id);
    });
  }

  if (params.buildingId && params.buildingId.length > 0) {
    params.buildingId.forEach((id) => {
      if (id && id !== "all") query.append("buildingId", id);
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

  const res = await api.get<TechniqueResponse>(
    `/resources/all?${query.toString()}`,
  );
  return res.data;
};

export const techniqueCreate = async (
  data: TechniqueCreateRequest,
): Promise<TechniqueItem> => {
  const res = await api.post<TechniqueItem>("/resources/types", data);
  return res.data;
};

export const techniqueUpdate = async (
  id: number,
  data: TechniqueUpdateRequest,
): Promise<TechniqueItem> => {
  const res = await api.put<TechniqueItem>(`/resources/types/${id}`, data);
  return res.data;
};

export const techniqueDelete = async (id: number): Promise<void> => {
  await api.delete(`/resources/types/${id}`);
};
