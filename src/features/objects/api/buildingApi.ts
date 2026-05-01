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

export interface AccountantBuildingItem {
  name: string;
  type: string;
  amount: number;
  percent: number;
}

export interface AccountantBuildingData {
  items: AccountantBuildingItem[];
  building: Record<string, any>;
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

/** GET /pto/buildings/{id}/reports — obyekt hisoboti (dashboard) */
export interface BuildingReportTransaction {
  totalAgreement: number;
  totalAgreementPercent: number;
  income: number;
  incomePercent: number;
  rest: number;
  restPercent: number;
}

export interface BuildingReportMoneyItem {
  name: string;
  type: string;
  amount: number;
  percent: number;
}

export interface BuildingReportMoneyBlock {
  total: number;
  items: BuildingReportMoneyItem[];
}

export interface BuildingReportF3Item {
  filePath: string;
  name: string;
  size: number;
  mimeType: string;
  url: string;
  other?: {
    date?: string;
    amount?: number;
  };
}

export interface BuildingReportPtoF3 {
  total: number;
  items: BuildingReportF3Item[];
}

export interface BuildingReportCounterpartyRow {
  id: number;
  name: string;
  total: number | null;
  made: number | null;
  loan: number | null;
}

export interface BuildingReportPayload {
  transaction: BuildingReportTransaction;
  income: BuildingReportMoneyBlock;
  expense: BuildingReportMoneyBlock;
  loan: BuildingReportMoneyBlock;
  ptoF3: BuildingReportPtoF3;
  counterpartyReport: BuildingReportCounterpartyRow[];
}

export const getBuildingReports = async (
  id: number,
): Promise<BuildingReportPayload> => {
  const res = await api.get<ApiResponse<BuildingReportPayload>>(
    `/pto/buildings/${id}/reports`,
  );
  return res.data.data;
};

// GET - Obyekt accountant dashboard ma'lumotlarini olish
export const buildingAccountantGet = async (
  id: number,
): Promise<AccountantBuildingData> => {
  const res = await api.get<ApiResponse<AccountantBuildingData>>(
    `/accountants/buildings/${id}`,
  );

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

/** Obyekt hujjatlari bo‘limi: Шартнома, Файллар, Расмлар */
export type BuildingFileCategory = "CONTRACT" | "OTHER" | "IMAGE";

/** Upload response — bitta fayl yoki massiv */
export interface BuildingUploadFileItem {
  filePath: string;
  name: string;
  size: number;
  mimeType: string;
  url: string;
  other?: {
    date?: string;
    amount?: number;
  };
}

export interface BuildingUploadResponse {
  data: BuildingUploadFileItem | BuildingUploadFileItem[];
}

export interface BuildingF3UploadParams {
  amount: number;
  date: string;
}

/**
 * Obyekt bo‘yicha hujjat yuklash (Шартнома / Файллар / Расмлар).
 * POST /files?type=BUILDING&category=CONTRACT|OTHER|IMAGE&id={buildingId}
 * Response da yuklangan fayl(lar) uchun url qaytadi.
 */
export const uploadBuildingDocuments = async (
  buildingId: number,
  category: BuildingFileCategory,
  files: File[],
): Promise<BuildingUploadResponse> => {
  const formData = new FormData();
  files.forEach((file) => {
    formData.append("files", file);
  });
  const response = await api.post<BuildingUploadResponse>("/files", formData, {
    params: { type: "BUILDING", category, id: buildingId },
    headers: { "Content-Type": "multipart/form-data" },
  });
  return response.data;
};

/**
 * F3 hujjat yuklash.
 * POST /pto/buildings/files/f3?amount={amount}&date={date}&id={buildingId}
 */
export const uploadBuildingF3Documents = async (
  buildingId: number,
  params: BuildingF3UploadParams,
  files: File[],
): Promise<BuildingUploadResponse> => {
  const formData = new FormData();
  files.forEach((file) => {
    formData.append("files", file);
  });

  const response = await api.post<BuildingUploadResponse>(
    "/pto/buildings/files/f3",
    formData,
    {
      params: {
        id: buildingId,
        amount: params.amount,
        date: params.date,
      },
      headers: { "Content-Type": "multipart/form-data" },
    },
  );

  return response.data;
};

/** Response.data ni har doim massiv qilib qaytaradi */
export function normalizeUploadResponse(
  res: BuildingUploadResponse,
): BuildingUploadFileItem[] {
  const d = res.data;
  return Array.isArray(d) ? d : [d];
}

/**
 * Upload files to the server (umumiy)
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
