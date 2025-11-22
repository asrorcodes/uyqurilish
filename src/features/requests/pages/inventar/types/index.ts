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
// INVENTAR-SPECIFIC TYPES
// ======================================

export interface Item {
  id: number;
  imageUrl?: string | null;
  code: string;
  name: string;
  unit: string;
  requestedQty: number;
  givenQty: number;
  price: number;
  contractor?: string;
  contractorId?: number | null;
  note?: string;
}

export interface Group {
  id: number;
  sourceName: string;
  requestedDate: string;
  deliveryDate: string | null;
  givenDate?: string | null;
  status: "Tasdiqlandi" | "Rad etildi" | "Kutilmoqda" | "Jo'natildi";
  requisitionStatus?: string; // Original API status (PENDING, ACCEPTED, REJECTED)
  note?: string;
  items: Item[];
  total: TotalItem[];
}

export type RequisitionSubResponse = RequisitionGroup;

