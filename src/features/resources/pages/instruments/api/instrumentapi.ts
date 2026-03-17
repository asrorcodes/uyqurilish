import { api } from "@/shared/lib/axios";
import type {
  InstrumentResponse,
  InstrumentItem,
  InstrumentCreateRequest,
  InstrumentUpdateRequest,
} from "../types/instrumentTypes.ts";

// ======================================
// INSTRUMENTS API
// ======================================

export interface InstrumentsParams {
  page?: number;
  size?: number;
  search?: string;
  type?: "INSTRUMENT";
  workCategoryId?: string[];
  buildingId?: string[];
  unitId?: string[];
  sorts?: Array<{ field: string; direction: "asc" | "desc" }>;
}

// GET - Barcha instrumentlarni olish
export const instrumentsGet = async (
  params: InstrumentsParams,
): Promise<InstrumentResponse> => {
  const query = new URLSearchParams();

  query.append("page", String(params.page || 0));
  query.append("size", String(params.size || 10));
  query.append("type", "INSTRUMENT");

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

  const res = await api.get<InstrumentResponse>(
    `/resources/all?${query.toString()}`,
  );
  return res.data;
};

// POST - Yangi instrument qo'shish
export const instrumentCreate = async (
  data: InstrumentCreateRequest,
): Promise<InstrumentItem> => {
  const res = await api.post<InstrumentItem>("/resources/types", data);
  return res.data;
};

// PUT - Instrumentni tahrirlash
export const instrumentUpdate = async (
  id: number,
  data: InstrumentUpdateRequest,
): Promise<InstrumentItem> => {
  const res = await api.put<InstrumentItem>(`/resources/types/${id}`, data);
  return res.data;
};

// DELETE - Instrumentni o'chirish
export const instrumentDelete = async (id: number): Promise<void> => {
  await api.delete(`/resources/types/${id}`);
};
