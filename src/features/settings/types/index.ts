// ======================================
// UNIT TYPES
// ======================================

export interface UnitItem {
  id: number;
  name: string;
  code: string;
  unitType: 'WORK' | 'MATERIAL' | 'TECHNIQUE' | 'INSTRUMENT' | 'SALARY' | 'OTHER';
  createdAt: string;
  updatedAt: string;
}

// ======================================
// API REQUEST/RESPONSE TYPES
// ======================================

export interface UnitResponse {
  data: UnitItem[];
  message: string | null;
  statusCode: number;
  metadata: {
    page?: number;
    size?: number;
    total?: number;
  };
}

export interface UnitSingleResponse {
  data: UnitItem;
  message: string | null;
  statusCode: number;
  metadata: {};
}

export interface UnitCreateRequest {
  name: string;
  code: string;
  unitType: 'WORK' | 'MATERIAL' | 'TECHNIQUE' | 'INSTRUMENT' | 'SALARY' | 'OTHER';
}

export interface UnitUpdateRequest {
  name?: string;
  code?: string;
  unitType?: 'WORK' | 'MATERIAL' | 'TECHNIQUE' | 'INSTRUMENT' | 'SALARY' | 'OTHER';
}

export interface UnitsParams {
  page?: number;
  size?: number;
  search?: string;
  unitType?: 'WORK' | 'MATERIAL' | 'TECHNIQUE' | 'INSTRUMENT' | 'SALARY' | 'OTHER' | null;
  sorts?: Array<{ field: string; direction: 'asc' | 'desc' }>;
}
