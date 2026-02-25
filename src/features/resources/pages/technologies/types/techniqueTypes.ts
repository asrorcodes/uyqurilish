// ======================================
// TECHNIQUE TYPES
// ======================================

export interface TechniqueItem {
  id: number; // DataTable uchun kerak
  materialType: string;
  code: string;
  unit: string;
  planAmount: number;
  unitPrice?: number | null;
  usedAmount: number;
  amount: number;
  progressAmount: number;
  pendingAmount: number;
  planRestAmount: number;
  resourceTypeId: number;
  unitId: number;
  url: string;
  favorite: boolean;
  comment?: string | null;
}

// ======================================
// API REQUEST/RESPONSE TYPES
// ======================================

export interface TechniqueCreateRequest {
  name: string;
  code: string;
  category: string;
  unit: string;
  type: "MATERIAL" | "INSTRUMENT" | "TECHNIQUE";
}

export interface TechniqueUpdateRequest {
  name: string;
  code: string;
  category: string;
  unit: string;
  type: "MATERIAL" | "INSTRUMENT" | "TECHNIQUE";
}

// ======================================
// PAGINATION & METADATA
// ======================================

export interface Metadata {
  page: number;
  size: number;
  total: number;
}

export interface TechniqueResponse {
  data: TechniqueItem[];
  message: string | null;
  statusCode: number;
  metadata: Metadata;
}
