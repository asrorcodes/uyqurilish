import { api } from "@/shared/lib/axios";
import type {
  WorkResponse,
  WorkItem,
  ResourceItem,
  ResourceResponse,
  TaskItem,
  WorkPlanData,
} from "../types/workPlan";

// ======================================
// WORKS REQUIRED API
// ======================================

// GET - Barcha ishlarni olish (filterlash bilan)
// export interface WorksRequiredParams {
//   page?: number;
//   size?: number;
//   buildingId?: number[] | null;
//   buildingSectionId?: number[] | null;
//   workCategoryId?: number[] | null;
//   status?: string[] | null;
//   search?: string;
//   dateTo?: string;
//   dateFrom?: string;
// }

// export const worksRequiredGet = async (
//   params: WorksRequiredParams
// ): Promise<WorkResponse> => {
//   const query = new URLSearchParams();

//   query.append("page", String(params.page || 0));
//   query.append("size", String(params.size || 10));

//   if (params.dateTo) query.append("start", String(params.dateFrom));
//   if (params.dateFrom) query.append("end", String(params.dateTo));
//   if (params.buildingId) query.append("buildingId", String(params.buildingId));
//   if (params.buildingSectionId)
//     query.append("buildingSectionId", String(params.buildingSectionId));
//   if (params.workCategoryId)
//     query.append("workCategoryId", String(params.workCategoryId));
//   if (params.status) query.append("status", params.status);
//   if (params.search && params.search.trim() !== "")
//     query.append("search", params.search);

//   const res = await api.get<WorkResponse>(
//     `/pto/works/required?${query.toString()}`
//   );
//   return res.data;
// };

// GET - Barcha ishlarni olish (filterlash bilan)
export interface WorksRequiredParams {
  page?: number;
  size?: number;
  buildingId?: number[];
  buildingSectionId?: number[];
  workCategoryId?: number[];
  status?: string[];
  search?: string;
  dateTo?: string;
  dateFrom?: string;
}

export const worksRequiredGet = async (
  params: WorksRequiredParams,
): Promise<WorkResponse> => {
  const query = new URLSearchParams();

  query.append("page", String(params.page || 0));
  query.append("size", String(params.size || 10));

  if (params.dateFrom) query.append("start", params.dateFrom);
  if (params.dateTo) query.append("end", params.dateTo);

  // Array parametrlarni har bir qiymat uchun alohida qo'shish
  if (params.buildingId && params.buildingId.length > 0) {
    params.buildingId.forEach((id) => {
      query.append("buildingId", String(id));
    });
  }

  if (params.buildingSectionId && params.buildingSectionId.length > 0) {
    params.buildingSectionId.forEach((id) => {
      query.append("buildingSectionId", String(id));
    });
  }

  if (params.workCategoryId && params.workCategoryId.length > 0) {
    params.workCategoryId.forEach((id) => {
      query.append("workCategoryId", String(id));
    });
  }

  if (params.status && params.status.length > 0) {
    params.status.forEach((status) => {
      query.append("status", status);
    });
  }

  if (params.search && params.search.trim() !== "") {
    query.append("search", params.search);
  }

  const res = await api.get<WorkResponse>(
    `/pto/works/required?${query.toString()}`,
  );
  return res.data;
};

// POST - Yangi ish qo'shish
export interface WorkCreateRequest {
  categoryName: string;
  workCode: string;
  workTypeName: string;
  workTypeUnit: string;
  amount: number;
  unitPrice: number;
  moneyTypeId: number;
  buildingSectionId: number;
  start: string | null;
  end: string | null;
  comment?: string | null;
  items: TaskItem[];
}

export const worksRequiredCreate = async (
  data: WorkCreateRequest,
): Promise<WorkItem> => {
  const res = await api.post<WorkItem>("/pto/works/required", data);
  return res.data;
};

// PUT - Ishni tahrirlash
export interface WorkUpdateRequest {
  categoryName: string;
  workCode: string;
  workTypeName: string;
  workTypeUnit: string;
  amount: number;
  unitPrice: number;
  moneyTypeId: number;
  buildingSectionId: number;
  start: string;
  end: string;
  comment?: string | null;
  items: TaskItem[];
}

export const worksRequiredUpdate = async (
  id: number,
  data: WorkUpdateRequest,
): Promise<WorkItem> => {
  const res = await api.put<WorkItem>(`/pto/works/required/${id}`, data);
  return res.data;
};

// API dan keladigan to'liq response tipi
interface ApiResponse<T> {
  data: T;
  message: string;
  statusCode: number;
  metadata: any;
  time: string;
}

// Funksiya
export const getWorkRequiredById = async (
  id: number,
): Promise<WorkPlanData> => {
  const res = await api.get<ApiResponse<WorkPlanData>>(
    `/pto/works/required/${id}`,
  );
  return res.data.data; // e'tibor: res.data — ApiResponse, res.data.data — WorkPlanData
};

// DELETE - Ishni o'chirish
export const worksRequiredDelete = async (id: number): Promise<void> => {
  await api.delete(`/pto/works/required/${id}`);
};

// YANGI: Resources API
export interface ResourceCreateRequest {
  type: string;
  resourceCode: string;
  resourceName: string;
  unit: string;
  amount: number;
  unitPrice: number;
  moneyTypeId: number;
  requiredWorkId: number;
}

export interface ResourceUpdateRequest {
  type: string;
  resourceCode: string;
  resourceName: string;
  unit: string;
  amount: number;
  unitPrice: number;
  moneyTypeId: number;
  requiredWorkId: number;
}

export const getRequiredResources = async (
  requiredWorkId: number,
  page: number = 0,
  size: number = 100,
  start?: string,
  end?: string,
): Promise<ResourceResponse> => {
  const query = new URLSearchParams();

  query.append("requiredWorkId", String(requiredWorkId));
  query.append("page", String(page));
  query.append("size", String(size));

  if (start) query.append("start", start);
  if (end) query.append("end", end);

  const res = await api.get<ResourceResponse>(
    `/pto/works/required/resources?${query.toString()}`,
  );
  return res.data;
};

export const createResource = async (
  data: ResourceCreateRequest,
): Promise<ResourceItem> => {
  const res = await api.post<ResourceItem>(
    "/pto/works/required/resources",
    data,
  );
  return res.data;
};

export const updateResource = async (
  id: number,
  data: ResourceUpdateRequest,
): Promise<ResourceItem> => {
  const res = await api.put<ResourceItem>(
    `/pto/works/required/resources/${id}`,
    data,
  );
  return res.data;
};

export const deleteResource = async (id: number): Promise<void> => {
  await api.delete(`/pto/works/required/resources/${id}`);
};

// ======================================
// WORK TYPE UNITS API
// ======================================

export interface UnitItem {
  id: number;
  name: string;
  code: string;
  unitType: string;
  createdAt: string;
  updatedAt: string;
}

export interface UnitResponse {
  data: UnitItem[];
  message: string | null;
  statusCode: number;
  metadata: {
    page: number;
    size: number;
    total: number;
  };
}

export const getWorkTypeUnits = async (): Promise<UnitResponse> => {
  const res = await api.get<UnitResponse>(
    "/resources/units?page=0&size=100&type=WORK",
  );
  return res.data;
};

// ======================================
// MONEY TYPES API
// ======================================

export interface MoneyTypeItem {
  id: number;
  name: string;
  code: string;
}

export interface MoneyTypesResponse {
  data: MoneyTypeItem[];
  message: string | null;
  statusCode: number;
  metadata: null;
}

export const getMoneyTypes = async (): Promise<MoneyTypesResponse> => {
  const res = await api.get<MoneyTypesResponse>("/moneys/types");
  return res.data;
};

// Brigadirlar API — /me/staffs (sahifalangan bo'lishi mumkin; barcha sahifalarni yig'amiz)

const BRIGADIRS_PAGE_SIZE = 1000;
const BRIGADIRS_MAX_PAGES = 50;

function extractBrigadirRows(payload: unknown): unknown[] {
  if (!payload) return [];
  if (Array.isArray(payload)) return payload;
  if (typeof payload !== "object") return [];
  const o = payload as Record<string, unknown>;
  if (Array.isArray(o.data)) return o.data;
  if (Array.isArray(o.content)) return o.content;
  return [];
}

function extractBrigadirTotal(payload: unknown): number | null {
  if (!payload || typeof payload !== "object") return null;
  const o = payload as Record<string, unknown>;
  const meta = o.metadata;
  if (meta && typeof meta === "object" && "total" in meta) {
    const t = (meta as { total?: unknown }).total;
    if (typeof t === "number" && !Number.isNaN(t)) return t;
  }
  if (typeof o.totalElements === "number") return o.totalElements;
  if (typeof o.total === "number") return o.total;
  return null;
}

/** Barcha brigadirlar: kerak bo'lsa bir necha sahifa ketma-ket so'raladi (lazy/infinite o'rniga). */
export const getBrigadirs = async (requiredWorkId?: number) => {
  const aggregated: unknown[] = [];
  let page = 0;

  for (; page < BRIGADIRS_MAX_PAGES; page += 1) {
    const query = new URLSearchParams();
    query.set("role", "CHIEF");
    query.set("page", String(page));
    query.set("size", String(BRIGADIRS_PAGE_SIZE));
    if (requiredWorkId) {
      query.set("requiredWorkId", String(requiredWorkId));
    }

    const res = await api.get(`/me/staffs?${query.toString()}`);
    const body = res.data;
    const rows = extractBrigadirRows(body);
    const total = extractBrigadirTotal(body);

    if (rows.length === 0) break;

    aggregated.push(...rows);

    if (rows.length < BRIGADIRS_PAGE_SIZE) break;
    if (total != null && aggregated.length >= total) break;
  }

  const out: unknown[] = [];
  const seenIds = new Set<number>();
  for (const row of aggregated) {
    if (row && typeof row === "object" && typeof (row as { id?: unknown }).id === "number") {
      const id = (row as { id: number }).id;
      if (seenIds.has(id)) continue;
      seenIds.add(id);
    }
    out.push(row);
  }
  return out;
};

export interface BrigadirsPageParams {
  page?: number;
  size?: number;
  search?: string;
  requiredWorkId?: number;
}

export interface BrigadirsPageResponse<T = any> {
  data: T[];
  metadata?: {
    page?: number;
    size?: number;
    total?: number;
  };
}

/** Bir sahifalik brigadirlar ro'yxati (lazy loading + search uchun). */
export const getBrigadirsPage = async ({
  page = 0,
  size = 30,
  search,
  requiredWorkId,
}: BrigadirsPageParams): Promise<BrigadirsPageResponse> => {
  const query = new URLSearchParams();
  query.set("role", "CHIEF");
  query.set("page", String(page));
  query.set("size", String(size));
  if (search?.trim()) query.set("search", search.trim());
  if (requiredWorkId) query.set("requiredWorkId", String(requiredWorkId));

  const res = await api.get(`/me/staffs?${query.toString()}`);
  const body = res.data;
  const rows = extractBrigadirRows(body);
  const total = extractBrigadirTotal(body) ?? rows.length;

  return {
    data: rows as any[],
    metadata: {
      page,
      size,
      total,
    },
  };
};

export interface ResourceType {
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

type GetResourceTypesParams = {
  workCategoryId?: number;
  search?: string;
  unitId?: number;
  type?: "WORK" | "MATERIAL" | "TECHNIQUE" | "INSTRUMENT" | "SALARY" | "OTHER";
  page?: number;
  size?: number;
  sort?: string[];
};

export const getResourceTypes = async (
  params: GetResourceTypesParams,
): Promise<ResourceType[]> => {
  const query = new URLSearchParams();

  if (params.workCategoryId)
    query.append("workCategoryId", String(params.workCategoryId));
  if (params.search) query.append("search", params.search);
  if (params.unitId) query.append("unitId", String(params.unitId));
  if (params.type) query.append("type", params.type);

  query.append("page", String(params.page ?? 0));
  query.append("size", String(params.size ?? 10));
  params.sort?.forEach((s) => query.append("sort", s));

  const res = await api.get<ApiResponse<ResourceType[]>>(
    `/resources/types?${query.toString()}`,
  );

  return res.data.data; // axios: res.data -> wrapper, res.data.data -> array
};
