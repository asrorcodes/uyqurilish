// ======================================
// REQUEST MONEY TYPES
// ======================================

export interface MoneyRequestItem {
  id: number;
  requisitionId: number;
  date: string;
  status: "PENDING" | "ACCEPTED" | "REJECTED";
  userName: string;
  type: string;
  sourceId: number;
  userId: number;
  finance: {
    moneyType: string;
    moneyTypeId: number;
    total: number;
    made: number;
    rest: number;
    request: number;
  };
  comment?: string | null;
  hasDetail?: boolean; // Backend'dan keladigan detail mavjudligini ko'rsatadi
}

export interface MoneyRequestCreateRequest {
  type: "REQUEST_MONEY";
  sub: {
    moneyTypeId: number;
    amount: number;
    comment: string;
    sourceId: number;
  };
}

export interface MoneyRequestUpdateRequest {
  amount: number;
  moneyTypeId: number;
  comment?: string | null;
}

export interface MoneyRequestResponse {
  data: MoneyRequestItem[];
  message: string | null;
  statusCode: number;
  metadata: {
    page: number;
    size: number;
    total: number;
  };
}
