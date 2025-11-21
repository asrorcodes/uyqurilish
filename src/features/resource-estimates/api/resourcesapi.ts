import { api } from "@/shared/lib/axios";
import type {
  ResourceEstimateResponse,
  ResourceEstimateItem,
  ResourceType,
} from "../types/resourcestimateTypes";
import type {
  ResourceEstimateCreateRequest,
  ResourceEstimateUpdateRequest,
  RequiredResourceUpdateRequest,
} from "../types/resourcestimateTypes";

// Re-export types for convenience
export type { 
  ResourceEstimateCreateRequest, 
  ResourceEstimateUpdateRequest,
  RequiredResourceUpdateRequest 
};

// ======================================
// RESOURCE ESTIMATES API (SHARED)
// ======================================

export interface ResourceEstimatesParams {
  page?: number;
  size?: number;
  search?: string;
  type?: ResourceType; // MATERIAL, INSTRUMENT, TECHNIQUE, SALARY, OTHER, WORK
  workCategoryId?: number;
  categoryId?: number;
  buildingId?: number;
  sectionId?: number;
  sorts?: Array<{ field: string; direction: 'asc' | 'desc' }>;
}

// GET - Barcha resurslarni olish (type bo'yicha)
export const resourceEstimatesGet = async (
  params: ResourceEstimatesParams
): Promise<ResourceEstimateResponse> => {
  const query = new URLSearchParams();

  query.append("page", String(params.page || 0));
  query.append("size", String(params.size || 10));

  // Agar type berilsa qo'shamiz, yo'qsa All uchun hammasi keladi
  if (params.type) {
    query.append("type", params.type);
  }

  if (params.search && params.search.trim() !== "")
    query.append("search", params.search);
  if (params.workCategoryId)
    query.append("workCategoryId", String(params.workCategoryId));
  if (params.categoryId)
    query.append("categoryId", String(params.categoryId));
  if (params.buildingId)
    query.append("buildingId", String(params.buildingId));
  if (params.sectionId)
    query.append("sectionId", String(params.sectionId));
  
  // Sort parameters
  if (params.sorts && params.sorts.length > 0) {
    params.sorts.forEach((sort) => {
      query.append("sort", `${sort.field},${sort.direction}`);
    });
  }

  const res = await api.get<ResourceEstimateResponse>(
    `/resources/required?${query.toString()}`
  );
  return res.data;
};

// POST - Yangi resurs qo'shish
export const resourceEstimateCreate = async (
  data: ResourceEstimateCreateRequest
): Promise<ResourceEstimateItem> => {
  const res = await api.post<ResourceEstimateItem>("/resources/types", data);
  return res.data;
};

// PUT - Resursni tahrirlash
export const resourceEstimateUpdate = async (
  id: number,
  data: {
    name: string;
    code: string;
    category: string;
    unit: string;
    type: ResourceType;
  }
): Promise<ResourceEstimateItem> => {
  const res = await api.put<ResourceEstimateItem>(
    `/resources/types/${id}`,
    data
  );
  return res.data;
};

// DELETE - Resursni o'chirish
export const resourceEstimateDelete = async (id: number): Promise<void> => {
  await api.delete(`/resources/types/${id}`);
};

// PUT - Favorite ni yangilash
export const updateFavorite = async (
  type: string,
  id: number,
  isFavorite: boolean
): Promise<void> => {
  await api.put(
    "/favorites",
    undefined,
    {
      params: {
        isFavorite,
        type,
        id,
      },
    }
  );
};