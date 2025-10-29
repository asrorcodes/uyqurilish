// ======================================
// PERMISSIONS TYPES
// ======================================

// Requisition Types
export type RequisitionType = "WORK" | "REQUEST_MATERIAL" | "REQUEST_MATERIAL_WAREHOUSE" | "REQUEST_MONEY";

// Source Types
export type SourceType = "WAREHOUSE" | "BUILDING" | null;

// Role Types
export type RoleType = 
  | "ADMIN"
  | "EMPLOYEE"
  | "PTO"
  | "HR"
  | "DRIVER"
  | "ACCOUNTANT"
  | "STAFF"
  | "MECHANIC"
  | "SUPPLIER"
  | "FOREMAN"
  | "DIRECTOR"
  | "SUPER_ADMIN"
  | "CHIEF"
  | "WAREHOUSEMAN";

export interface PermissionItem {
  id: number;
  requisitionType: RequisitionType;
  roleFrom: RoleType;
  roleTo: RoleType;
  sourceType: SourceType;
  requestMoney: RoleType | null;
  requestMaterialFrom: RoleType | null;
  requestMaterialTo: RoleType | null;
  returnMaterialFrom: RoleType | null;
  returnMaterialTo: RoleType | null;
}

export interface PermissionMetadata {
  page: number;
  size: number;
  total: number;
}

// ======================================
// API REQUEST/RESPONSE TYPES
// ======================================

export interface PermissionCreateRequest {
  requisitionType: RequisitionType;
  roleFrom: RoleType;
  roleTo: RoleType;
  sourceType: SourceType;
  requestMoney: RoleType | null;
  requestMaterialFrom: RoleType | null;
  requestMaterialTo: RoleType | null;
  returnMaterialFrom: RoleType | null;
  returnMaterialTo: RoleType | null;
}

export interface PermissionUpdateRequest {
  requisitionType: RequisitionType;
  roleFrom: RoleType;
  roleTo: RoleType;
  sourceType: SourceType;
  requestMoney: RoleType | null;
  requestMaterialFrom: RoleType | null;
  requestMaterialTo: RoleType | null;
  returnMaterialFrom: RoleType | null;
  returnMaterialTo: RoleType | null;
}

export interface PermissionsResponse {
  data: PermissionItem[];
  message: string | null;
  statusCode: number;
  metadata: PermissionMetadata;
}
