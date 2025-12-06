// Board types
export type BoardStatus = 'CREATED' | 'IN_PROGRESS' | 'FINISHED' | 'ARCHIVED';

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
  // Progress calculation
  progress?: number; // 0-100
  completedAmount?: number; // Completed amount
  totalAmount?: number; // Total amount
}

export interface BoardFilters {
  search?: string;
  buildingId?: number | null;
  buildingSectionId?: number | null;
  workCategoryId?: number | null;
  bossId?: number | null;
  startDate?: string | null;
  endDate?: string | null;
}

export interface MoveToProgressRequest {
  requiredWorkId: number;
  bossId: number;
  start: string;
  end: string;
  comment?: string | null;
}

