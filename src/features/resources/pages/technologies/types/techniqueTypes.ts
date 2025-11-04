// ======================================
// TECHNIQUE TYPES
// ======================================

export interface TechniqueItem {
  id: number; // DataTable uchun kerak
  materialType: string;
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
  favorite?: boolean;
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
