import type { Files } from "../api/boardApi";

// Board types
export type BoardStatus =
  | "CREATED"
  | "IN_PROGRESS"
  | "FINISHED"
  | "ARCHIVED"
  | "COMPLETED";

export interface BoardWorkItem {
  id: number;
  workType: string;
  workTypeId: number;
  workCode?: string;
  categoryName: string;
  bossName?: string;
  boosId?: number;
  unit: string;
  unitId: number;
  amount: number;
  moneyType: string;
  moneyTypeId: number;
  unitPrice: number;
  status: BoardStatus;
  buildingName: string;
  buildingId: number;
  buildingSectionName: string;
  buildingSectionId: number;
  requisitionId?: number;
  requiredWorkId?: number;
  start: string;
  end: string;
  createdAt?: string; // For IN_PROGRESS and FINISHED status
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
  // Progress calculation
  progress?: number; // 0-100
  completedAmount?: number; // Completed amount
  totalAmount?: number; // Total amount
  totalPrice: number;
  // Ordering (backenddagi order maydoni)
  order?: number;
  buildingColor: string | null;
  originalStatus?: "IN_PROGRESS" | "PENDING" | "COMPLETED" | "ARCHIVED" | "CREATED";
  /** Объект бўлимидаги қаватлар сони (қаватлар бўйича тақсимот учун). */
  floorCount?: number;
}

// FIXED: Separate response for Resources
export interface BoardResourceResponse {
  data: BoardResourceItem[];
  message: string | null;
  statusCode: number;
  metadata: Metadata;
}

export interface Metadata {
  page: number;
  size: number;
  total: number;
}

export interface BoardResourceItem {
  id: number;
  type: string;
  resourceCode: string;
  resourceName: string;
  unit: string | null;
  amount: number;
  unitPrice: number;
  moneyType: string;
  moneyTypeId: number;
  requiredWorkId: number;
}

/**
 * "Яратилди" устуни бўйича progress филтри (API параметри).
 * - `null`/undefined: барчаси (фильтр йўқ).
 */
export type CreatedProgressStatus =
  | "NOT_STARTED"
  | "IN_PROGRESS"
  | "COMPLETED";

export interface BoardFilters {
  search?: string;
  buildingIds?: string[];
  buildingSectionIds?: string[];
  workCategoryIds?: string[];
  categoryIds?: string[];
  bossId?: string[];
  startDate?: string | null;
  endDate?: string | null;
  /** "Яратилди" устуни — progress бўйича филтр (API: progressStatus). */
  progressStatus?: CreatedProgressStatus | null;
}

export interface MoveToProgressRequest {
  requiredWorkId: number;
  bossId: number;
  start: string;
  end: string;
  comment?: string | null;
}
