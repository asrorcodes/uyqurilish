// Work Order types
export interface WorkOrder {
  id: number;
  workType: string;
  workTypeId: number;
  bossName: string;
  boosId: number;
  unit: string;
  unitId: number;
  amount: number;
  moneyType: string;
  moneyTypeId: number;
  unitPrice: number;
  requisitionStatus: "PENDING" | "APPROVED" | "REJECTED" | "COMPLETED";
  buildingName: string;
  buildingId: number;
  buildingSectionName: string | null;
  buildingSectionId: number | null;
  requiredWorkId?: number;
  requiredWorkName?: string;
  start: string;
  end: string;
  comment: string | null;
}

// Work Resource (child of Work Order)
export interface WorkResource {
  id: number;
  resourceTypeId: number;
  resourceTypeName?: string;
  unitPrice: number;
  amount: number;
  moneyTypeId: number;
  moneyType?: string;
  workOrderId: number;
  isResource?: boolean; // Flag to identify as child
}

// API Request/Response types
export interface WorkOrderCreateRequest {
  type: "WORK";
  sub: {
    requiredWorkId: number;
    items: Array<{
      bossId: number;
      workTypeId: number;
      startDate: string;
      endDate: string;
      amount: number;
      moneyTypeId: number;
      unitPrice: number;
      resources?: Array<{
        resourceTypeId: number;
        amount: number;
        price: number;
        moneyTypeId: number;
      }>;
    }>;
  };
}

export interface WorkOrderUpdateRequest {
  workTypeId: number;
  bossName: string;
  boosId: number;
  unitId: number;
  amount: number;
  unitPrice: number;
  moneyTypeId: number;
  requiredWorkId: number;
  requisitionId: number;
  start: string;
  end: string;
  status?: string;
  comment?: string | null;
}

export interface WorkResourceCreateRequest {
  resourceTypeId: number;
  unitPrice: number;
  amount: number;
  moneyTypeId: number;
  workOrderId: number;
}

export interface WorkResourceUpdateRequest {
  resourceTypeId: number;
  unitPrice: number;
  amount: number;
  moneyTypeId: number;
  workOrderId: number;
}

