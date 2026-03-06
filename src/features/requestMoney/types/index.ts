// Money requisitions (pul so'rovlari) – API response va filter turlari

export type MoneyRequisitionStatus = "PENDING" | "ACCEPTED" | "ARCHIVED";

export interface MoneyRequisitionFinance {
  moneyType: string;
  moneyTypeId: number;
  total: number;
  made: number;
  rest: number;
  request: number;
}

export interface MoneyRequisitionItem {
  id: number;
  requisitionId: number;
  date: string;
  status: MoneyRequisitionStatus;
  userName: string;
  type: string;
  sourceId: number;
  userId: number;
  finance: MoneyRequisitionFinance;
  transactionId: number | null;
  comment: string | null;
  madeComment: string | null;
  hasDetail: boolean;
  madeDate: string | null;
  buildingName: string;
  buildingId: number;
  /** WORK_ORDER | COUNTER_PARTY – detail modal qaysi API/ko‘rinishda ochilishini belgilaydi */
  detailType?: "WORK_ORDER" | "COUNTER_PARTY";
}

export interface MoneyRequisitionsResponse {
  data: MoneyRequisitionItem[];
  message: string | null;
  statusCode: number;
  metadata: {
    page: number;
    size: number;
    total: number;
  };
}

export interface MoneyRequisitionsParams {
  status?: MoneyRequisitionStatus;
  from?: string; // YYYY-MM-DD
  to?: string; // YYYY-MM-DD
  buildingId?: number;
  userId?: number;
  search?: string;
  page?: number;
  size?: number;
  type?: "WORK_ORDER" | "COUNTER_PARTY";
}

/** Board: datePreset 7|15|30 kun; Table: from/to (start_date, end_date) */
export interface MoneyBoardFiltersType {
  search?: string;
  buildingId?: number | null;
  userId?: number | null;
  from?: string | null;
  to?: string | null;
  /** Board view: 7, 15, 30 kun preset */
  datePreset?: 7 | 15 | 30 | null;
  statusFilter?: MoneyRequisitionStatus | "all" | null;
  type?: "WORK_ORDER" | "COUNTER_PARTY";
}
