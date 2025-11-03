import type {
  Counterparty,
  TotalItem,
  RequisitionResponse,
  RequisitionItem,
  RequisitionGroup,
} from "../../work/types";

// Re-export shared types
export type {
  Counterparty,
  TotalItem,
  RequisitionResponse,
  RequisitionItem,
};

// ======================================
// REQUEST-SPECIFIC TYPES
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
  materials: Material[];
  moneyTypeId: number;
}

export interface SourceRow {
  id: number;
  sourceName: string;
  requestedDate: string;
  deliveryDate: string | null;
  givenDate?: string | null;
  status: "Tasdiqlandi" | "Rad etildi" | "Kutilmoqda";
  note?: string;
  contractors: ContractorRow[];
  total: TotalItem[];
}

export type RequisitionSubResponse = RequisitionGroup;

