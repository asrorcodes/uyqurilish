import { api } from "@/shared/lib/axios";
import type {
  WorksResponse,
  WorksParams,
  WorkUpdateRequest,
  WorkItem,
  WorkOrderResourceParams,
  WorkOrderResourceResponse,
} from "../types/works";
export type { WorksParams } from "../types/works";

// ======================================
// WORKS API
// ======================================

// GET - Barcha ishlarni olish
export const getWorks = async (params: WorksParams): Promise<WorksResponse> => {
  const query = new URLSearchParams();

  query.append("page", String(params.page || 0));
  query.append("size", String(params.size || 20)); // Default size optimallashtirildi

  if (params.search) {
    query.append("search", params.search);
  }

  if (params.bossId) {
    query.append("bossId", String(params.bossId));
  }

  if (params.buildingId) {
    query.append("buildingId", String(params.buildingId));
  }

  if (params.workCategoryId) {
    query.append("workCategoryId", String(params.workCategoryId));
  }

  if (params.status) {
    query.append("status", params.status);
  }

  // Add sort parameters
  if (params.sorts && params.sorts.length > 0) {
    params.sorts.forEach((sort) => {
      query.append("sort", `${sort.field},${sort.direction}`);
    });
  }

  const res = await api.get<WorksResponse>(
    `/foreman/works/orders?${query.toString()}`
  );
  return res.data;
};

// PUT - Ishni tahrirlash
export const updateWork = async (
  id: number,
  data: WorkUpdateRequest
): Promise<WorkItem> => {
  const res = await api.put<WorkItem>(`/foreman/works/orders/${id}`, data);
  return res.data;
};

// DELETE - Ishni o'chirish
export const deleteWork = async (id: number): Promise<void> => {
  await api.delete(`/foreman/works/orders/${id}`);
};

// POST - Rasm yuklash
export const uploadWorkImage = async (
  id: number,
  file: File
): Promise<void> => {
  const formData = new FormData();
  formData.append("image", file);
  
  await api.post(
    `/files/${id}/images?type=WORK_ORDER`,
    formData,
    {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    }
  );
};

// POST - Resurslarni biriktirish
export interface ResourceAttachmentRequest {
  resourceTypeId: number;
  unitPrice: number;
  amount: number;
  moneyTypeId: number;
  workOrderId: number;
}

export const attachResourcesToWork = async (
  resources: ResourceAttachmentRequest[]
): Promise<void> => {
  await api.post(`/foreman/works/orders/resources/all`, resources);
};

// ======================================
// WORK ORDER RESOURCE POOLING
// ======================================

export const getWorkOrderResources = async (
  requiredWorkId: number,
  params: WorkOrderResourceParams
): Promise<WorkOrderResourceResponse> => {
  const query = new URLSearchParams();

  query.append("type", params.type);
  query.append("page", String(params.page ?? 0));
  query.append("size", String(params.size ?? 10));

  if (params.search) {
    query.append("search", params.search);
  }

  const res = await api.get<WorkOrderResourceResponse>(
    `/pto/works/required/${requiredWorkId}/resources/all?${query.toString()}`
  );
  return res.data;
};