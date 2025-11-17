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
  restAmount?: number; // Qoldiq - finance -> rest
  materials: Material[];
  moneyTypeId: number;
  requestAmount?: number;
  requestId?: number; // Request ID for status update (lastRequest.id)
  status?: string | null; // Status - status
}

export interface SourceRow {
  id: number;
  sourceName: string;
  requestedDate: string;
  deliveryDate: string | null;
  givenDate?: string | null;
  status: "Tasdiqlandi" | "Rad etildi" | "Kutilmoqda";
  requisitionStatus?: string; // Original API status (PENDING, ACCEPTED, REJECTED)
  note?: string;
  contractors: ContractorRow[];
  total: TotalItem[];
}

export type RequisitionSubResponse = RequisitionGroup;

