// ======================================
// WORKS TYPES
// ======================================

import type { Files } from "../../board/api/boardApi";

export interface WorkItem {
  id: number;
  workType: string;
  workTypeId: number;
  workCode?: string;
  categoryName: string;
  bossName: string;
  boosId: number;
  unit: string;
  unitId: number;
  amount: number;
  moneyType: string;
  moneyTypeId: number;
  unitPrice: number;
  requisitionStatus:
    | 'PENDING'
    | 'ACCEPTED'
    | 'REJECTED'
    | 'COMPLETED'
    | 'CREATED'
    | 'IN_PROGRESS';
  status: 'CREATED' | 'COMPLETED' | 'REJECTED' | 'IN_PROGRESS' | 'ARCHIVED';
  buildingName: string;
  buildingId: number;
  buildingSectionName: string;
  buildingSectionId: number;
  requisitionId: number;
  requiredWorkId: number;
  start: string;
  end: string;
  comment: string | null;
  finance?: {
    moneyType: string;
    moneyTypeId: number;
    total: number;
    made: number;
    rest: number;
  };
  files: Files[];
  images: Files[];
}

// ======================================
// API REQUEST/RESPONSE TYPES
// ======================================

export interface WorksParams {
  page?: number;
  size?: number;
  search?: string;
  bossId?: number;
  buildingId?: number;
  workCategoryId?: number;
  status?: string;
  sorts?: Array<{ field: string; direction: 'asc' | 'desc' }>; // Sort parameters
}

export interface WorkUpdateRequest {
  workTypeId: number;
  bossName: string;
  boosId: number;
  unitId: number;
  amount: number;
  unitPrice: number;
  status:
    | 'CREATED'
    | 'IN_PROGRESS'
    | 'COMPLETED'
    | 'ACCEPTED'
    | 'REJECTED'
    | 'ARCHIVED';
  moneyTypeId: number;
  requiredWorkId: number;
  requisitionId: number;
  start: string;
  end: string;
  comment: string | null;
}

// ======================================
// RESOURCE POOLING TYPES
// ======================================

export type WorkOrderResourceTab = 'MATERIAL' | 'INSTRUMENT' | 'TECHNIQUE';

export interface WorkOrderResourceItem {
  materialType: string;
  /** Backenddan keladigan resurs nomi (masalan: "СТАЛЬ УГЛОВАЯ 90Х90Х6 ММ") */
  name?: string;
  code: string;
  amount: number;
  price: number;
  moneyType: string;
  moneyTypeId: number;
  resourceTypeId: number;
  unit: string;
  unitId: number;
  sourceName: string;
  categoryName: string;
  categoryId: number;
  sourceId: number;
  comment: string | null;
  url: string;
  createdAt: string;
  favorite: boolean;
  planAmount?: number;
  usedAmount?: number;
}

export interface WorkOrderResourceParams {
  type: WorkOrderResourceTab;
  page?: number;
  size?: number;
  search?: string;
}

export interface WorkOrderResourceResponse {
  data: WorkOrderResourceItem[];
  message: string | null;
  statusCode: number;
  metadata: Metadata;
}

// ======================================
// PAGINATION & METADATA
// ======================================

export interface Metadata {
  page: number;
  size: number;
  total: number;
}

export interface WorksResponse {
  data: WorkItem[];
  message: string | null;
  statusCode: number;
  metadata: Metadata;
}

// ======================================
// FILTER TYPES
// ======================================

export interface BossItem {
  id: number;
  name: string;
}

export interface BuildingItem {
  id: number;
  name: string;
}

export interface StatusItem {
  value: string;
  label: string;
}
