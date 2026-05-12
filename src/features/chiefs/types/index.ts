// ======================================
// CHIEF TYPES
// ======================================

export interface ChiefItem {
  id: number;
  fullName: string;
  phone: string;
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
  status: "ACTIVE" | "INACTIVE";
}

export interface ChiefDisplayItem {
  id: number;
  fullName: string;
  phone: string;
  job: string;
  workCount: number | null;
  total: number | null;
  prePayment: number | null;
  rest: number | null;
  comment: string | null;
}

export interface ChiefsHeader {
  total: number;
  prePayment: number;
  rest: number;
  instrumentsTotal: number;
}

export interface ChiefsListResponse {
  items: ChiefDisplayItem[];
  header: ChiefsHeader;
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

export interface HistoryItem {
  prePayments: PrePayments[];
  instruments: Instruments[];
}

export interface ChiefWorkItem {
  id: number;
  building: string;
  buildingSection: string;
  workType: string;
  total: number;
  prePayment: number;
  rest: number;
  comment: string;
}

export interface ChiefWorksHeader {
  total: number;
  prePayment: number;
  rest: number;
  instrumentsTotal: number;
}

export interface ChiefWorksResponse {
  items: ChiefWorkItem[];
  header: ChiefWorksHeader;
}

export interface WorkTransaction {
  id: number;
  createdAt: string;
  amount: number;
  moneyType: string;
  comment: string;
}

export interface ChiefInstrumentItem {
  id: number;
  building: string;
  buildingSection: string;
  workType: string;
  createdAt: string;
  name: string;
  amount: number;
  price: number;
  total: number;
}

export interface ChiefInstrumentsResponse {
  items: ChiefInstrumentItem[];
  header: ChiefWorksHeader; // same shape as works header
}

export interface Instruments {
  workType: string;
  date: string;
  name: string;
  amount: number;
  unitPrice: number;
  total: number;
}

export interface PrePayments {
  workType: string;
  date: string;
  made: number;
  comment: string;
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
  status?: "ACTIVE" | "INACTIVE";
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
  status?: "ACTIVE" | "INACTIVE";
}

// ======================================
// PAGINATION & METADATA
// ======================================

export interface Metadata {
  page: number;
  size: number;
  total: number;
}

export interface ChiefResponse<T> {
  data: T[];
  message: string | null;
  statusCode: number;
  metadata: Metadata | null;
}

// ======================================
// SALARIES TYPES
// ======================================

export interface SalaryHeaderMonth {
  name: string;
  year: number;
}

export interface SalaryFinanceEntry {
  name: string;
  amount: number;
  year: number;
}

export interface SalaryBodyItem {
  id: number;
  fullName: string;
  job: string;
  total: number;
  rest: number;
  finance: SalaryFinanceEntry[];
}

export interface SalariesData {
  header: SalaryHeaderMonth[];
  bodies: SalaryBodyItem[];
  years: number[];
}

export interface SalariesApiResponse {
  data: SalariesData;
  message: string | null;
  statusCode: number;
  metadata: Metadata | null;
  time: string;
}
