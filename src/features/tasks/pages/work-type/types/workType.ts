// ======================================
// WORK TYPE TYPES
// ======================================

export interface WorkTypeItem {
  id: number;
  name: string;
  code: string;
  category: string;
  category_id: number;
  unit: string;
  unitCode: string;
  unit_id: number;
  createdAt: string;
  updatedAt: string;
}

export interface UnitItem {
  id: number;
  name: string;
  code: string;
  unitType: string;
  createdAt: string;
  updatedAt: string;
}

export interface CategoryItem {
  id: number;
  name: string;
  createdAt: string;
  comment: string | null;
}

// ======================================
// API REQUEST/RESPONSE TYPES
// ======================================

export interface WorkTypeCreateRequest {
  name: string;
  code: string;
  category: string;
  unit: string;
  type: string;
}

export interface WorkTypeUpdateRequest {
  name: string;
  code: string;
  category: string;
  unit: string;
  type: string;
}

// ======================================
// PAGINATION & METADATA
// ======================================

export interface Metadata {
  page: number;
  size: number;
  total: number;
}

export interface WorkTypeResponse {
  data: WorkTypeItem[];
  message: string | null;
  statusCode: number;
  metadata: Metadata;
}

export interface UnitsResponse {
  data: UnitItem[];
  message: string | null;
  statusCode: number;
  metadata: Metadata;
}

export interface CategoriesResponse {
  data: CategoryItem[];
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
  editable?: boolean;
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
