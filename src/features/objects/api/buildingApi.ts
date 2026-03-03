import { api } from "@/shared/lib/axios";
import type {
  BuildingResponse,
  BuildingItem,
  BuildingCreateRequest,
  BuildingUpdateRequest,
} from "../types/building";

// ======================================
// BUILDINGS API
// ======================================

export interface BuildingsParams {
  page?: number;
  size?: number;
  search?: string;
  status?: "NOT_STARTED" | "IN_PROGRESS" | "COMPLETED" | "SUSPENDED" | null;
  sorts?: Array<{ field: string; direction: "asc" | "desc" }>; // Sort parameters
}

export interface ApiResponse<T> {
  data: T;
  message: string;
  statusCode: number;
  metadata: unknown;
  time: string;
}

// GET - Barcha obyektlarni olish
export const buildingsGet = async (
  params: BuildingsParams,
): Promise<BuildingResponse> => {
  const query = new URLSearchParams();

  query.append("page", String(params.page || 0));
  query.append("size", String(params.size || 10));

  if (params.search && params.search.trim() !== "")
    query.append("search", params.search);
  if (params.status) query.append("status", params.status);

  // Add sort parameters
  if (params.sorts && params.sorts.length > 0) {
    params.sorts.forEach((sort) => {
      query.append("sort", `${sort.field},${sort.direction}`);
    });
  }

  const res = await api.get<BuildingResponse>(
    `/pto/buildings?${query.toString()}`,
  );
  return res.data;
};

// GET - Barcha obyektlarni olish
export const buildingGet = async (id: string): Promise<BuildingItem> => {
  const res = await api.get<ApiResponse<BuildingItem>>(`/pto/buildings/${id}`);

  return res.data.data;
};

// POST - Yangi obyekt qo'shish
export const buildingCreate = async (
  data: BuildingCreateRequest,
): Promise<BuildingItem> => {
  const res = await api.post<BuildingItem>("/pto/buildings", data);
  return res.data;
};

// PUT - Obyektni tahrirlash
export const buildingUpdate = async (
  id: number,
  data: BuildingUpdateRequest,
): Promise<BuildingItem> => {
  const res = await api.put<BuildingItem>(`/pto/buildings/${id}`, data);
  return res.data;
};

// DELETE - Obyektni o'chirish
export const buildingDelete = async (id: number): Promise<void> => {
  await api.delete(`/pto/buildings/${id}`);
};

// PUT - Rasm yuklash
export const uploadBuildingImage = async (
  id: number,
  file: File,
): Promise<void> => {
  const formData = new FormData();
  formData.append("image", file);

  await api.put(`/images?type=BuildingEntity&id=${id}`, formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });
};

export type FileType =
  | "USER"
  | "ORGANIZATION"
  | "BUILDING"
  | "BUILDING_SECTION"
  | "COUNTERPARTY"
  | "RESOURCE_TYPE"
  | "TRANSACTION"
  | "WORK_ORDER";

/**
 * Upload files to the server
 * @param type - Type of entity
 * @param id - Entity ID
 * @param files - Files to upload
 */
export const uploadFiles = async (
  type: FileType,
  id: number,
  files: File[],
): Promise<any> => {
  const formData = new FormData();

  files.forEach((file) => {
    formData.append("files", file);
  });

  const response = await api.post(`/files`, formData, {
    params: {
      type,
      id,
    },
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });

  return response.data;
};

/**
 * Delete a file
 * @param path - File path to delete
 */
export const deleteFile = async (path: string): Promise<any> => {
  const response = await api.delete(`/files`, {
    params: {
      path,
    },
  });

  return response.data;
};
