import { api } from "@/shared/lib/axios";
import type {
  WorkOrder,
  WorkResource,
  WorkOrderCreateRequest,
  WorkOrderUpdateRequest,
  WorkResourceCreateRequest,
  WorkResourceUpdateRequest,
  RequisitionGroup,
} from "../types";

export type {
  WorkResourceCreateRequest,
  WorkResourceUpdateRequest,
};

// ==========================================
// LOOKUP DATA (for dropdowns)
// ==========================================

export interface WorkType {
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

export interface Staff {
  id: number;
  fullName: string;
  phoneNumber: string;
  buildings: string[];
  jobTitle: string;
  salary: number;
  moneyType: string;
  moneyTypeId: number;
  roles: Array<{ id: string; name: string }>;
  createdAt: string;
  comment: string | null;
  status: string;
}

export interface BuildingSection {
  id: number;
  name: string;
  contractNumber: string;
  startDate: string;
  endDate: string;
  totalAmount: number;
  totalAmountMoney: string;
  status: string;
  usedAmount: number;
  usedAmountMoney: string;
  difference: number;
  completionPercent: number;
  comment: string | null;
  imageUrl: string;
}

export interface RequiredWork {
  id: number;
  categoryName: string;
  workCode: string;
  workTypeName: string;
  workTypeUnit: string;
  amount: number;
  moneyType: string;
  unitPrice: number | null;
  status: string;
  buildingSectionName: string;
  buildingSectionId: number;
  start: string;
  end: string;
  comment: string | null;
}

export const getWorkTypes = async (params?: { page?: number; size?: number; search?: string }) => {
  const response = await api.get<{
    data: WorkType[];
    metadata: { page: number; size: number; total: number };
  }>("/resources/types", {
    params: {
      type: "WORK",
      page: params?.page ?? 0,
      size: params?.size ?? 100,
      search: params?.search,
    },
  });
  return response.data;
};

export const getResourceTypes = async (params?: { page?: number; size?: number; search?: string }) => {
  const response = await api.get<{
    data: WorkType[];
    metadata: { page: number; size: number; total: number };
  }>("/resources/types", {
    params: {
      page: params?.page ?? 0,
      size: params?.size ?? 1000,
      search: params?.search,
    },
  });
  return response.data;
};

export const getChiefStaffs = async () => {
  const response = await api.get<{
    data: Staff[];
  }>("/me/staffs", {
    params: {
      role: "CHIEF",
    },
  });
  return response.data;
};

export const getBuildingSections = async (params?: { page?: number; size?: number }) => {
  const response = await api.get<{
    data: BuildingSection[];
    metadata: { page: number; size: number; total: number };
  }>("/pto/buildings/sections", {
    params: {
      page: params?.page ?? 0,
      size: params?.size ?? 100,
    },
  });
  return response.data;
};

export const getRequiredWorks = async (params?: { page?: number; size?: number }) => {
  const response = await api.get<{
    data: RequiredWork[];
    metadata: { page: number; size: number; total: number };
  }>("/pto/works/required", {
    params: {
      page: params?.page ?? 0,
      size: params?.size ?? 100,
    },
  });
  return response.data;
};

// ==========================================
// WORK ORDERS (Parent)
// ==========================================

export const getWorkOrders = async (params: {
  page: number;
  size: number;
  search?: string;
}) => {
  const response = await api.get<{
    data: WorkOrder[];
    metadata: { page: number; size: number; total: number };
  }>("/requisitions", {
    params: {
      page: params.page,
      size: params.size,
      search: params.search,
      type: "WORK",
    },
  });
  return response.data;
};

export const createWorkOrder = async (data: WorkOrderCreateRequest) => {
  const response = await api.post<{ data: WorkOrder }>(
    "/requisitions",
    data
  );
  return response.data;
};

export const updateWorkOrder = async (
  id: number,
  data: WorkOrderUpdateRequest
) => {
  const response = await api.put<{ data: WorkOrder }>(
    `/foreman/works/orders/${id}`,
    data
  );
  return response.data;
};

export const deleteWorkOrder = async (id: number) => {
  const response = await api.delete(
    `/foreman/works/orders/${id}`
  );
  return response.data;
};

// ==========================================
// WORK RESOURCES (Children)
// ==========================================

// GET - Requisition sub details (lazy loading)
export const getRequisitionSub = async (requisitionId: number) => {
  const response = await api.get<{ data: RequisitionGroup[] }>(
    `/requisitions/${requisitionId}/sub`
  );
  return response.data;
};

export const getWorkResources = async (workOrderId: number) => {
  const response = await api.get<{ data: WorkResource[] }>(
    `/foreman/works/orders/resources`,
    {
      params: { workOrderId },
    }
  );
  return response.data;
};

export const createWorkResource = async (data: WorkResourceCreateRequest) => {
  const response = await api.post<{ data: WorkResource }>(
    "/foreman/works/orders/resources",
    data
  );
  return response.data;
};

export const updateWorkResource = async (
  id: number,
  data: WorkResourceUpdateRequest
) => {
  const response = await api.put<{ data: WorkResource }>(
    `/foreman/works/orders/resources/${id}`,
    data
  );
  return response.data;
};

export const deleteWorkResource = async (id: number) => {
  const response = await api.delete(
    `/foreman/works/orders/resources/${id}`
  );
  return response.data;
};

