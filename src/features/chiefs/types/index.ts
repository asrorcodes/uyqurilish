// ======================================
// CHIEF TYPES
// ======================================

export interface ChiefItem {
  id: number;
  fullName: string;
  phoneNumber: string;
  password?: string;
  buildings: Array<{ id: number; name: string }>;
  buildingIds: number[];
  jobTitle: string;
  salary: number | null;
  moneyType: string;
  moneyTypeId: number;
  roles: RoleItem[];
  createdAt: string;
  comment: string | null;
  files: any[];
  status: 'ACTIVE' | 'INACTIVE';
}

export interface RoleItem {
  id: string | number;
  name: string;
}

export interface BuildingItem {
  id: number;
  name: string;
  code?: string;
}

export interface MoneyTypeItem {
  id: number;
  name: string;
  code: string;
}

// ======================================
// API REQUEST/RESPONSE TYPES
// ======================================

export interface ChiefCreateRequest {
  fullName: string;
  phoneNumber: string;
  password: string;
  buildingIds: number[];
  salary: number | null;
  moneyTypeId: number;
  jobTitle: string;
  roles: RoleItem[];
  comment?: string | null;
}

export interface ChiefUpdateRequest {
  fullName: string;
  phoneNumber: string;
  password?: string;
  buildingIds: number[];
  salary: number | null;
  moneyTypeId: number;
  jobTitle: string;
  roles: RoleItem[];
  comment?: string | null;
  status?: 'ACTIVE' | 'INACTIVE';
}

// ======================================
// PAGINATION & METADATA
// ======================================

export interface Metadata {
  page: number;
  size: number;
  total: number;
}

export interface ChiefResponse {
  data: ChiefItem[];
  message: string | null;
  statusCode: number;
  metadata: Metadata | null;
}
