import { api } from "@/shared/lib/axios";
import type { BuildingSection } from "@/types/buildSection";

interface BuildingSectionResponse {
  data: BuildingSection[];
  message: string | null;
  statusCode: number;
  metadata: {
    page: number;
    size: number;
    total: number;
  };
}

export interface BuildingSectionCreateRequest {
  name: string;
  buildingId: number;
  totalValue: number | null;
  moneyTypeId: number | null;
  contractNumber: string | null;
  startedDate: string | null; // YYYY-MM-DD format
  endedDate: string | null; // YYYY-MM-DD format
  floorCount: number | null;
  comment: string | null;
}

export interface BuildingSectionUpdateRequest {
  name: string;
  buildingId: number;
  totalValue: number | null;
  moneyTypeId: number | null;
  contractNumber: string | null;
  startedDate: string | null;
  endedDate: string | null;
  floorCount: number | null;
  comment: string | null;
}

// Barcha bo'limlarni olish
export const buildingSectionApi = async (
  size: number = 100,
): Promise<BuildingSectionResponse> => {
  const res = await api.get<BuildingSectionResponse>(
    `/pto/buildings/sections?page=0&size=${size}`,
  );
  return res.data;
};

// Bitta obyektning bo'limlarini olish
export const getBuildingSectionsByBuildingId = async (
  buildingId: number,
  page: number = 0,
  size: number = 10,
): Promise<BuildingSectionResponse> => {
  const res = await api.get<BuildingSectionResponse>(
    `/pto/buildings/sections?buildingId=${buildingId}&page=${page}&size=${size}`,
  );
  return res.data;
};

// POST - Yangi bo'lim qo'shish
export const createBuildingSection = async (
  data: BuildingSectionCreateRequest,
): Promise<BuildingSection> => {
  const res = await api.post<BuildingSection>("/pto/buildings/sections", data);
  return res.data;
};

// PUT - Bo'limni tahrirlash
export const updateBuildingSection = async (
  id: number,
  data: BuildingSectionUpdateRequest,
): Promise<BuildingSection> => {
  const res = await api.put<BuildingSection>(
    `/pto/buildings/sections/${id}`,
    data,
  );
  return res.data;
};

// DELETE - Bo'limni o'chirish
export const deleteBuildingSection = async (id: number): Promise<void> => {
  await api.delete(`/pto/buildings/sections/${id}`);
};

/**
 * Board Filters uchun maxsus - faqat /buildings/sections dan oladi (/pto siz)
 * Hech qayerga tasir qilmaslik uchun alohida funksiya.
 */
export const getBuildingSectionsV1 = async (params?: {
  buildingId?: number;
  search?: string;
  size?: number;
}): Promise<BuildingSectionResponse> => {
  const res = await api.get<BuildingSectionResponse>("/buildings/sections", {
    params: {
      buildingId: params?.buildingId,
      search: params?.search,
      page: 0,
      size: params?.size ?? 100,
    },
  });
  return res.data;
};
