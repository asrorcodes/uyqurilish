// ======================================
// EMPLOYEE TYPES
// ======================================

export interface EmployeeItem {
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
  status: 'ACTIVE' | 'DISABLED' | 'DELETED';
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

export interface EmployeeCreateRequest {
  fullName: string;
  phoneNumber: string;
  password: string;
  buildingIds: number[];
  salary: number | null;
  moneyTypeId: number;
  jobTitle: string | null;
  roles: RoleItem[];
  comment?: string | null;
  status?: 'ACTIVE' | 'DISABLED';
}

export interface EmployeeUpdateRequest {
  fullName: string;
  phoneNumber: string;
  password?: string;
  buildingIds: number[];
  salary: number | null;
  moneyTypeId: number;
  jobTitle: string;
  roles: RoleItem[];
  comment?: string | null;
  status?: 'ACTIVE' | 'DISABLED' | 'DELETED';
}

// ======================================
// PAGINATION & METADATA
// ======================================

export interface Metadata {
  page: number;
  size: number;
  total: number;
}

export interface EmployeeResponse {
  data: EmployeeItem[];
  message: string | null;
  statusCode: number;
  metadata: Metadata;
}

// ======================================
// TABLE TYPES
// ======================================

export type DataTableColumn<T> = {
  id: string;
  label: string;
  accessor: keyof T;
  width?: number;
  editable?: boolean | ((row: T) => boolean);
  render?: (value: any, row: T) => React.ReactNode;
  maxLength?: number;
};

export type DataTableAction<T> = {
  label: string;
  icon?: React.ReactNode;
  onClick: (row: T) => void;
  variant?: 'default' | 'destructive' | 'outline' | 'ghost';
  show?: (row: T) => boolean;
};

export type DataTableConfig<T> = {
  columns: DataTableColumn<T>[];
  actions?: DataTableAction<T>[];
  enableSelection?: boolean;
  enableFavorite?: boolean;
  enablePagination?: boolean;
  itemsPerPage?: number;
  emptyMessage?: string;
};
