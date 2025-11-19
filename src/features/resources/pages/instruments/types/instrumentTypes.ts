// ======================================
// INSTRUMENT TYPES
// ======================================

export interface InstrumentItem {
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

export interface InstrumentCreateRequest {
  name: string;
  code: string;
  category: string;
  unit: string;
  type: 'MATERIAL' | 'INSTRUMENT' | 'TECHNIQUE';
}

export interface InstrumentUpdateRequest {
  name: string;
  code: string;
  category: string;
  unit: string;
  type: 'MATERIAL' | 'INSTRUMENT' | 'TECHNIQUE';
}

// ======================================
// PAGINATION & METADATA
// ======================================

export interface Metadata {
  page: number;
  size: number;
  total: number;
}

export interface InstrumentResponse {
  data: InstrumentItem[];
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
