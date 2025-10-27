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

// Barcha bo'limlarni olish
export const buildingSectionApi = async (): Promise<BuildingSectionResponse> => {
  const res = await api.get<BuildingSectionResponse>("/pto/buildings/sections?page=0&size=1000");
  return res.data;
};

// Bitta obyektning bo'limlarini olish
export const getBuildingSectionsByBuildingId = async (
  buildingId: number,
  page: number = 0,
  size: number = 1000
): Promise<BuildingSectionResponse> => {
  const res = await api.get<BuildingSectionResponse>(
    `/pto/buildings/sections?buildingId=${buildingId}&page=${page}&size=${size}`
  );
  return res.data;
};