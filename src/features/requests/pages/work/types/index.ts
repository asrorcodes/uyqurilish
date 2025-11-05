// Work Order types
export interface WorkOrder {
  id: number;
  requisitionId?: number; // API dan kelayotgan requisitionId
  workType: string;
  workTypeId: number;
  status?: string; // API dan kelayotgan status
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

// ======================================
// SHARED REQUISITION TYPES (for Material requests)
// ======================================

export interface Counterparty {
  id: number;
  name: string;
  phone: string;
  debit: number;
  moneyTypeId: number;
  moneyType: string;
  credit: number;
  responsiblePerson: string;
}

export interface TotalItem {
  moneyType: string;
  moneyTypeId: number;
  amount: number;
}

export interface MoneyRequest {
  id: number;
  amount: number;
  date: string;
  moneyType: string;
  moneyTypeId: number;
  status: string | null;
}

export interface RequisitionItem {
  id: number;
  name: string;
  resourceTypeId: number;
  unit: string;
  unitId: number;
  madeAmount: number;
  unitPrice: number;
  moneyType: string | null;
  requestAmount: number;
  sourceFromName: string | null;
  sourceFromId: number;
  sourceToName: string | null;
  sourceToId: number;
  url?: string;
  code?: string;
}

export interface RequisitionGroup {
  name: string;
  id: number;
  total: TotalItem[];
  rest: TotalItem[];
  request: MoneyRequest | null;
  items: RequisitionItem[];
}

export interface RequisitionResponse {
  total: TotalItem[];
  counterparties?: Counterparty[];
  sourceToName: string;
  sourceToId: number;
  requisitionId: number;
  comment: string | null;
  deliveryDate: string | null;
  deliveredDate: string | null;
  createdDate: string | null;
  requisitionStatus: string;
}

