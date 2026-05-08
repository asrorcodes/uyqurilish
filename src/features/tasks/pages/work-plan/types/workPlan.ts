// Work Item
export interface WorkItem {
  id: number;
  categoryName: string;
  workCode: string;
  workTypeName: string;
  workTypeId?: number; // Ish turi ID
  workTypeUnit: string;
  amount: number;
  moneyType: string | null;
  moneyTypeId: number | null;
  unitPrice: number | null;
  total?: number | null;
  status: "NOT_STARTED" | "PROGRESS" | "COMPLETED" | string;
  buildingSectionName: string;
  buildingSectionId: number;
  start: string;
  end: string;
  comment: string | null;
  children?: WorkItem[];
  isResource?: boolean;
  requiredWorkId?: number; // FIXED: Added for resources
  isFavorite?: boolean;
  isModified?: boolean;
  totalUsedPrice: number;
  totalUsedAmount?: number | null;
  diffTotalPrice: number;
}

export interface WorkPlanData {
  id: number;
  categoryName: string;
  workCode: string;
  workTypeName: string;
  workTypeUnit: string;
  workTypeId: number;
  amount: number;
  moneyType: string;
  unitPrice: number;
  status: string;
  buildingSectionName: string;
  buildingSectionId: number;
  start: string;
  end: string;
  comment: string;
  total: number;
  totalUsedPrice: number;
  totalUsedAmount: number;
  diffTotalPrice: number;
  items: Array<{
    id: number;
    type: "MATERIAL" | "INSTRUMENT" | "TECHNIQUE" | "OTHER" | "SALARY";
    resourceCode: string;
    resourceName: string;
    unit: string;
    amount: number;
    unitPrice: number;
    moneyType: string;
    moneyTypeId: number;
    workCategoryId: number;
  }>;
}

export interface TaskPayload {
  categoryName: string;
  workCode: string;
  workTypeName: string;
  workTypeUnit: string;
  amount: number;
  unitPrice: number;
  moneyTypeId: number;
  buildingSectionId: number;
  start: string;
  end: string;
  comment: string;
  items: TaskItem[];
}

export interface SubResource {
  id: number;
  type: SubResourceType;
  resourceCode: string;
  resourceName: string;
  unit: string;
  amount: number;
  unitPrice: number;
  moneyTypeId: number;
}
export type SubResourceType =
  | "MATERIAL"
  | "INSTRUMENT"
  | "TECHNIQUE"
  | "OTHER"
  | "SALARY";

export interface TaskItem {
  id: number | null;
  type: SubResourceType;
  resourceCode: string;
  resourceName: string;
  unit: string;
  amount: number;
  unitPrice: number;
  moneyTypeId: number;
}

// Resource Item (API'dan keladigan)
export interface ResourceItem {
  id: number;
  type: string;
  resourceCode: string;
  resourceName: string;
  unit: string | null;
  amount: number;
  unitPrice: number;
  moneyType: string;
  moneyTypeId: number;
  requiredWorkId: number;
  workCategoryId: number;
  isFavorite: boolean;
  usedAmount: number | null;
  totalUsedPrice: number | null;
  diffTotalPrice: number;
}

// Metadata for pagination
export interface Metadata {
  page: number;
  size: number;
  total: number;
}

// API Response for Works
export interface WorkResponse {
  data: WorkItem[];
  message: string | null;
  statusCode: number;
  metadata: Metadata;
}

// FIXED: Separate response for Resources
export interface ResourceResponse {
  data: ResourceItem[];
  message: string | null;
  statusCode: number;
  metadata: Metadata;
}

// Unit Item for workTypeUnit select
export interface UnitItem {
  id: number;
  name: string;
  code: string;
  unitType: string;
  createdAt: string;
  updatedAt: string;
}

// Money Type Item
export interface MoneyTypeItem {
  id: number;
  name: string;
  code: string;
}

// Table Types
export type DataTableColumn<T> = {
  id: string;
  label: string;
  accessor: keyof T;
  width?: number;
  editable?: boolean | ((row: T) => boolean); // FIXED: Allow function for editable
  render?: (value: any, row: T) => React.ReactNode;
  maxLength?: number; // FIXED: Added maxLength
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
