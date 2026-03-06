// ======================================
// BUILDING TYPES
// ======================================

export interface BuildingItem {
  id: number;
  name: string;
  contractNumber: string;
  startDate: string;
  endDate: string;
  totalValue: number;
  totalAmountMoney: string;
  status: "NOT_STARTED" | "IN_PROGRESS" | "COMPLETED" | "SUSPENDED";
  usedAmount: number;
  usedMoneyAmount: string;
  restMoneyAmount:number;
  pendingMoneyAmount:number;
  difference: number;
  completionPercent: number;
  comment: string | null;
  imageUrl: string | null;
  children?: BuildingItem[];
  isResource?: boolean;
  color: string;
  images: File[]
  files: File[]
}

export interface File {
  filePath: string;
  name: string;
  size: string;
  mimeType: string;
  url: string;
}

// ======================================
// API REQUEST/RESPONSE TYPES
// ======================================

export interface BuildingCreateRequest {
  name: string;
  status: "NOT_STARTED" | "IN_PROGRESS" | "COMPLETED" | "SUSPENDED";
  totalValue: number;
  moneyTypeId: number;
  contractNumber: string;
  startedDate: string;
  endedDate: string;
  lat: number;
  lang: number;
  comment?: string | null;
  color: string;
}

export interface BuildingUpdateRequest {
  name: string;
  status: "NOT_STARTED" | "IN_PROGRESS" | "COMPLETED" | "SUSPENDED";
  totalValue: number;
  moneyTypeId: number;
  contractNumber: string;
  startedDate: string;
  endedDate: string;
  lat: number;
  lang: number;
  comment?: string | null;
  color: string;
}

// ======================================
// PAGINATION & METADATA
// ======================================

export interface Metadata {
  page: number;
  size: number;
  total: number;
}

export interface BuildingResponse {
  data: BuildingItem[];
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
  variant?: "default" | "destructive" | "outline" | "ghost";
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
