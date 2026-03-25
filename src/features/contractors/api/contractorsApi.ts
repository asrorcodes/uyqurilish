import { api } from "@/shared/lib/axios";

// ======================================
// TYPES
// ======================================

export interface CounterPartyItem {
  id: number;
  name: string;
  requestCount?: number;
  contact?: string;
  phone: string;
  total?: number | null;
  made?: number | null;
  balance?: number | null;
  loan?: number | null;
  /** @deprecated use contact */
  responsiblePerson?: string;
  debit?: number;
  moneyTypeId?: number;
  moneyType?: string;
  credit?: number;
  email?: string;
  address?: string;
  tin?: string;
  oked?: string;
  mfi?: string;
  accountNumber?: string;
}

export interface CounterPartyMetadataOther {
  totalMade?: number | null;
  pending?: number | null;
  balance?: number | null;
  loan?: number | null;
}

export interface CounterPartyResponse {
  data: CounterPartyItem[];
  message: string | null;
  statusCode: number;
  metadata: {
    page?: number;
    size?: number;
    total?: number;
    other?: CounterPartyMetadataOther;
  };
}

export interface CounterPartyDetailResponse {
  data: CounterPartyItem;
  message: string | null;
  statusCode: number;
  metadata: null;
}

export interface CounterPartyCreateRequest {
  name: string;
  phone: string;
  responsiblePerson: string;
  email?: string | null;
  address?: string | null;
  debit?: number | null;
  moneyTypeId?: number | null;
  credit?: number | null;
  tin?: string | null;
  oked?: string | null;
  mfi?: string | null;
  accountNumber?: string | null;
}

export type CounterPartyUpdateRequest = CounterPartyCreateRequest;

// CounterParty Items Types
export interface CounterPartyItemFinance {
  moneyType: string;
  moneyTypeId: number;
  total: number;
  made: number;
  rest: number;
}

export interface CounterPartyItemResource {
  id: number;
  name: string;
  resourceTypeId: number;
  unit: string;
  unitId: number;
  madeAmount: number;
  unitPrice: number;
  moneyType: string;
  requestAmount: number;
  sourceFromName: string;
  sourceFromId: number;
  sourceToName: string;
  sourceToId: number;
  url: string;
  code: string;
}

export interface CounterPartyItemDetail {
  date: string;
  source: string;
  receiverName: string;
  supplierName: string;
  finance: CounterPartyItemFinance[];
  items: CounterPartyItemResource[];
}

export interface CounterPartyItemsResponse {
  data: CounterPartyItemDetail[];
  message: string | null;
  statusCode: number;
  metadata: {};
}

export interface CounterPartiesParams {
  page?: number;
  size?: number;
  sort?: string[];
}

/** GET /supplier/counterparties/:id/requisitions response item */
export interface CounterPartyRequisitionItem {
  id: number;
  deliveryDate: string;
  source: string;
  sourceId: number;
  receiver: string;
  supplier: string;
  total: number;
  madeTotal: number | null;
  rest: number;
}

export interface CounterPartyRequisitionsMetadataOther {
  totalMade?: number | null;
  pending?: number | null;
  balance?: number | null;
  loan?: number | null;
  phone?: string;
  name?: string;
  id?: number;
}

export interface CounterPartyRequisitionsResponse {
  data: CounterPartyRequisitionItem[];
  message: string | null;
  statusCode: number;
  metadata: {
    page?: number;
    total?: number;
    size?: number;
    other?: CounterPartyRequisitionsMetadataOther;
  };
}

export interface CounterPartyRequisitionsParams {
  page?: number;
  size?: number;
}

/** GET /supplier/counterparties/requisitions/:id/resources response item */
export interface RequisitionResourceItem {
  id: number;
  code: string;
  name: string;
  unit: string;
  requestAmount: number;
  madeAmount: number;
  unitPrice: number;
  totalPrice: number;
}

export interface RequisitionResourcesResponse {
  data: RequisitionResourceItem[];
  message: string | null;
  statusCode: number;
  metadata: unknown;
}

export interface RequisitionResourcesParams {
  page?: number;
  size?: number;
}

// ======================================
// API FUNCTIONS
// ======================================

// GET - Barcha counterpartylarni olish
export const getCounterParties = async (
  params: CounterPartiesParams = {},
): Promise<CounterPartyResponse> => {
  const query = new URLSearchParams();

  if (params.page !== undefined) {
    query.append("page", String(params.page));
  }
  if (params.size !== undefined) {
    query.append("size", String(params.size));
  }
  if (params.sort && params.sort.length > 0) {
    params.sort.forEach((sortItem) => {
      query.append("sort", sortItem);
    });
  }

  const res = await api.get<CounterPartyResponse>(
    `/supplier/counterparties?${query.toString()}`,
  );
  return res.data;
};

// GET - Bitta kontragent (tahrirlash modali uchun)
export const getCounterPartyById = async (
  id: number,
): Promise<CounterPartyItem> => {
  const res = await api.get<CounterPartyDetailResponse>(
    `/supplier/counterparties/${id}`,
  );
  return res.data.data;
};

// GET - Pul turlari (modal dropdown uchun)
export interface MoneyTypeItem {
  id: number;
  name: string;
  code: string;
}

export interface MoneyTypesResponse {
  data: MoneyTypeItem[];
  message: string | null;
  statusCode: number;
  metadata: null;
}

export const getMoneyTypes = async (): Promise<MoneyTypesResponse> => {
  const res = await api.get<MoneyTypesResponse>("/moneys/types");
  return res.data;
};

// POST - Yangi counterparty qo'shish
// Backend qaytaradi: { data: { id, name, ... }, message, statusCode }
export const createCounterParty = async (
  data: CounterPartyCreateRequest,
): Promise<CounterPartyItem> => {
  const res = await api.post<{ data: CounterPartyItem }>(
    "/supplier/counterparties",
    data,
  );
  const body = res.data as { data?: CounterPartyItem };
  return body.data ?? (res.data as unknown as CounterPartyItem);
};

// PUT - CounterParty ni tahrirlash
export const updateCounterParty = async (
  id: number,
  data: CounterPartyUpdateRequest,
): Promise<CounterPartyItem> => {
  const res = await api.put<CounterPartyItem>(
    `/supplier/counterparties/${id}`,
    data,
  );
  return res.data;
};

// DELETE - CounterParty ni o'chirish
export const deleteCounterParty = async (id: number): Promise<void> => {
  await api.delete(`/supplier/counterparties/${id}`);
};

// GET - CounterParty requisitions by ID
export const getCounterPartyRequisitions = async (
  id: number,
  params: CounterPartyRequisitionsParams = {},
): Promise<CounterPartyRequisitionsResponse> => {
  const query = new URLSearchParams();
  if (params.page !== undefined) query.append("page", String(params.page));
  if (params.size !== undefined) query.append("size", String(params.size));
  const res = await api.get<CounterPartyRequisitionsResponse>(
    `/supplier/counterparties/${id}/requisitions?${query.toString()}`,
  );
  return res.data;
};

// GET - Requisition resources (dropdown ochilganda)
export const getRequisitionResources = async (
  requisitionId: number,
  counterpartyId: number,
  params: RequisitionResourcesParams = {},
): Promise<RequisitionResourcesResponse> => {
  const query = new URLSearchParams();
  if (params.page !== undefined) query.append("page", String(params.page));
  if (params.size !== undefined) query.append("size", String(params.size));
  const res = await api.get<RequisitionResourcesResponse>(
    `/supplier/counterparties/${counterpartyId}/requisitions/${requisitionId}/resources?${query.toString()}`,
  );
  return res.data;
};

// GET - Tanlangan requisition lar (Pul berish modal uchun)
// GET /supplier/counterparties/:id/requisitions/selections?ids=...&page=0&size=100
export const getCounterPartyRequisitionsSelections = async (
  counterpartyId: number,
  requisitionIds: number[],
  params: { page?: number; size?: number } = {},
): Promise<CounterPartyRequisitionsResponse> => {
  const query = new URLSearchParams();
  requisitionIds.forEach((id) => query.append("ids", String(id)));
  if (params.page !== undefined) query.append("page", String(params.page));
  if (params.size !== undefined) query.append("size", String(params.size));
  const res = await api.get<CounterPartyRequisitionsResponse>(
    `/supplier/counterparties/${counterpartyId}/requisitions/selections?${query.toString()}`,
  );
  return res.data;
};

// GET - Tanlangan kontragentlar ma'lumotlari (Pul so'rash modal uchun)
export const getCounterPartiesSelections = async (
  ids: number[],
): Promise<{ data: CounterPartyItem[] }> => {
  if (ids.length === 0) return { data: [] };
  const query = new URLSearchParams();
  ids.forEach((id) => query.append("ids", String(id)));
  const res = await api.get<{ data: CounterPartyItem[] }>(
    `/supplier/counterparties/selections?${query.toString()}`,
  );
  return res.data;
};

// POST - Pul so'rash (kontragentlar uchun)
export interface CounterPartiesRequestItem {
  id: number;
  amount: number;
}

export interface CounterPartiesRequestBody {
  items: CounterPartiesRequestItem[];
  comment: string;
  path: string;
}

export const postCounterPartiesRequest = async (
  body: CounterPartiesRequestBody,
): Promise<unknown> => {
  const res = await api.post<unknown>(
    "/supplier/counterparties/requests",
    body,
  );
  return res.data;
};

// POST - Pul berish (requisition larga to'lov)
export interface RequisitionPayItem {
  id: number;
  madeAmount: number;
}

export interface RequisitionPayRequestBody {
  counterPartyId: number;
  items: RequisitionPayItem[];
}

export const postCounterPartyRequisitionsPay = async (
  body: RequisitionPayRequestBody,
): Promise<unknown> => {
  const res = await api.post<unknown>(
    "/supplier/counterparties/requisitions/pay",
    body,
  );
  return res.data;
};

// GET - To'lovlar tarixi (requisition bo'yicha)
export interface RequisitionPaymentItem {
  date: string;
  amount: number;
  comment: string | null;
  moneyType?: string | null;
}

export interface RequisitionPaymentsResponse {
  data: RequisitionPaymentItem[];
  message: string | null;
  statusCode: number;
  metadata?: unknown;
}

export const getRequisitionPayments = async (
  requisitionId: number,
): Promise<RequisitionPaymentsResponse> => {
  const res = await api.get<RequisitionPaymentsResponse>(
    `/supplier/counterparties/requisitions/${requisitionId}/payments`,
  );
  return res.data;
};

// GET - To'lovlar tarixi: /supplier/counterparties/:counterpartyId/requisitions/:requisitionId/histories
export interface RequisitionPaymentHistoriesResponse {
  data: RequisitionPaymentItem[];
  message: string | null;
  statusCode: number;
  metadata: null;
}

export const getRequisitionPaymentHistories = async (
  counterpartyId: number,
  requisitionId: number,
): Promise<RequisitionPaymentItem[]> => {
  const res = await api.get<RequisitionPaymentHistoriesResponse>(
    `/supplier/counterparties/${counterpartyId}/requisitions/${requisitionId}/histories`,
  );
  return res.data.data;
};

// GET - Bugalter uchun: /api/v1/accountants/counterparties/{id}/transactions
export interface AccountantTransactionItem {
  id: number;
  amount: number;
  moneyType: string;
  comment: string | null;
  createdAt: string;
}

export interface AccountantTransactionsParams {
  from?: string; // date string: "YYYY-MM-DD"
  to?: string; // date string: "YYYY-MM-DD"
  page?: number;
  size?: number;
}

export interface AccountantTransactionsResponse {
  data: AccountantTransactionItem[];
  message: string | null;
  statusCode: number;
  metadata: unknown;
}

export const getAccountantCounterpartyTransactions = async (
  counterpartyId: number,
  params: AccountantTransactionsParams = {},
): Promise<AccountantTransactionItem[]> => {
  const query = new URLSearchParams();
  if (params.from) query.append("from", params.from);
  if (params.to) query.append("to", params.to);
  if (params.page !== undefined) query.append("page", String(params.page));
  if (params.size !== undefined) query.append("size", String(params.size));
  const res = await api.get<AccountantTransactionsResponse>(
    `/accountants/counterparties/${counterpartyId}/transactions?${query.toString()}`,
  );
  return res.data.data;
};
