import { api } from "@/shared/lib/axios";

// ======================================
// TYPES
// ======================================

export interface CounterPartyItem {
  id: number;
  name: string;
  phone: string;
  debit: number;
  moneyTypeId: number;
  moneyType: string;
  credit: number;
  responsiblePerson: string;
  email?: string;
  address?: string;
  tin?: string;
  oked?: string;
  mfi?: string;
  accountNumber?: string;
}

export interface CounterPartyResponse {
  data: CounterPartyItem[];
  message: string | null;
  statusCode: number;
  metadata: {
    page?: number;
    size?: number;
    total?: number;
  };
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

// ======================================
// API FUNCTIONS
// ======================================

// GET - Barcha counterpartylarni olish
export const getCounterParties = async (
  params: CounterPartiesParams = {}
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
    `/supplier/counterparties?${query.toString()}`
  );
  return res.data;
};

// POST - Yangi counterparty qo'shish
export const createCounterParty = async (
  data: CounterPartyCreateRequest
): Promise<CounterPartyItem> => {
  const res = await api.post<CounterPartyItem>("/supplier/counterparties", data);
  return res.data;
};

// PUT - CounterParty ni tahrirlash
export const updateCounterParty = async (
  id: number,
  data: CounterPartyUpdateRequest
): Promise<CounterPartyItem> => {
  const res = await api.put<CounterPartyItem>(`/supplier/counterparties/${id}`, data);
  return res.data;
};

// DELETE - CounterParty ni o'chirish
export const deleteCounterParty = async (id: number): Promise<void> => {
  await api.delete(`/supplier/counterparties/${id}`);
};

// GET - CounterParty items by ID
export const getCounterPartyItems = async (
  id: number
): Promise<CounterPartyItemsResponse> => {
  const res = await api.get<CounterPartyItemsResponse>(
    `/supplier/counterparties/${id}/items`
  );
  return res.data;
};

