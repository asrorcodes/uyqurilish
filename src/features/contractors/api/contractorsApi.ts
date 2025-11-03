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
  email?: string;
  address?: string;
  debit?: number;
  moneyTypeId?: number;
  credit?: number;
  tin?: string;
  oked?: string;
  mfi?: string;
  accountNumber?: string;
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

