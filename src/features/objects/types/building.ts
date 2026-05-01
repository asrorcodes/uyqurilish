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
  moneyType: string;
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
  /** GET /pto/buildings/:id da files: category + dto.files / dto.images */
  files: BuildingFileCategoryDto[];
}

export interface BuildingFileItem {
  filePath: string;
  name: string;
  size: number;
  mimeType: string;
  url: string;
  other?: {
    date?: string;
    amount?: number;
  };
}

/** GET /pto/buildings/:id response da files shu ko‘rinishda */
export interface BuildingFileCategoryDto {
  category: "CONTRACT" | "OTHER" | "F3";
  dto: {
    files: BuildingFileItem[];
    images: BuildingFileItem[];
  };
}

/** building.files dan Шартнома / Файллар / Расмлар bo‘limlari uchun ajratib oladi */
export function getBuildingDocumentsByCategory(building: {
  files?: BuildingFileCategoryDto[];
}): {
  contractFiles: BuildingFileItem[];
  otherFiles: BuildingFileItem[];
  f3Files: BuildingFileItem[];
  otherImages: BuildingFileItem[];
  allImages: BuildingFileItem[];
  allFiles: BuildingFileItem[];
} {
  const list = building?.files ?? [];
  const contract = list.find((x) => x.category === "CONTRACT")?.dto ?? { files: [], images: [] };
  const other = list.find((x) => x.category === "OTHER")?.dto ?? { files: [], images: [] };
  const f3 = list.find((x) => x.category === "F3")?.dto ?? { files: [], images: [] };
  const contractFiles = [...contract.files, ...contract.images];
  const otherFiles = other.files;
  const f3Files = f3.files;
  const otherImages = other.images;
  const allImages = [...contract.images, ...other.images];
  const allFiles = [...contract.files, ...other.files, ...f3.files];
  return { contractFiles, otherFiles, f3Files, otherImages, allImages, allFiles };
}

/** Eski File type (backward compat) */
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
