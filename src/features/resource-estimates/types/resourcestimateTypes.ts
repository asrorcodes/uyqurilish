// ======================================
// RESOURCE ESTIMATE TYPES
// ======================================

export type ResourceType =
  | 'MATERIAL'
  | 'INSTRUMENT'
  | 'TECHNIQUE'
  | 'SALARY'
  | 'OTHER'
  | 'WORK';

export interface ResourceEstimateItem {
  id: number; // DataTable uchun kerak
  url: string;
  code: string;
  name: string;
  unit: string;
  unitId: number;
  amount: number;
  price: number;
  moneyType: string;
  comment: string | null;
  resourceTypeId: number;
  favorite: boolean;
  usedAmount?: number;
  totalUsedPrice?: number;
  category?: string; // GET da keladi
}

// ======================================
// API REQUEST/RESPONSE TYPES
// ======================================

export interface ResourceEstimateCreateRequest {
  name: string;
  code: string;
  category_id: number;
  unit_id: number;
}

export interface ResourceEstimateUpdateRequest {
  name: string;
  code: string;
  category_id: number;
  unit_id: number;
}

// Yangi API uchun (PUT /api/v1/pto/works/required/resources/{id})
export interface RequiredResourceUpdateRequest {
  type: ResourceType;
  resourceCode: string;
  resourceName: string;
  unit: string;
  amount: number;
  unitPrice: number;
  moneyTypeId: number;
  requiredWorkId: number;
}

// ======================================
// PAGINATION & METADATA
// ======================================

export interface Metadata {
  page: number;
  size: number;
  total: number;
}

export interface ResourceEstimateData {
  items: ResourceEstimateItem[];
  moneyType: string;
  total: number;
  usedTotal?: number;
}

export interface ResourceEstimateResponse {
  data: ResourceEstimateData;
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
