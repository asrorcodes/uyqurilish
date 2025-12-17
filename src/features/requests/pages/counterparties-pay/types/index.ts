import type {
  Counterparty,
  TotalItem,
  MoneyRequest,
  RequisitionResponse,
  RequisitionItem,
  RequisitionGroup,
} from "../../work/types";

// Re-export shared types
export type {
  Counterparty,
  TotalItem,
  MoneyRequest,
  RequisitionResponse,
  RequisitionItem,
};

// ======================================
// PAY-SPECIFIC TYPES
// ======================================

export interface Material {
  id: number;
  imageUrl?: string | null;
  code: string;
  name: string;
  unit: string;
  requestedQty: number;
  givenQty: number;
  price: number;
  note?: string;
}

export interface ContractorRow {
  id: number;
  contractorId: number;
  contractorName: string;
  totalAmount: number;
  totalGiven: number;
  restAmount: number;
  materials: Material[];
  moneyTypeId: number;
  requestAmount?: number;
  requestId?: number; // Request ID for pay (lastRequest.id)
  status?: string | null; // Status - status
}

export interface SourceRow {
  id: number;
  sourceName: string;
  requestedDate: string;
  deliveryDate: string | null;
  givenDate?: string | null;
  note?: string;
  contractors: ContractorRow[];
  total: TotalItem[];
  status: "Tasdiqlandi" | "Rad etildi" | "Kutilmoqda" | 'Jo‘natildi';
}

export type RequisitionSubResponse = RequisitionGroup;

