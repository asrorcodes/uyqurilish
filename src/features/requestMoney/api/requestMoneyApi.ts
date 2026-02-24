import { api } from "@/shared/lib/axios";

// Types used by this API (create/pay flows)
export interface MoneyRequestCreateRequest {
  type: "REQUEST_MONEY";
  sub: {
    moneyTypeId: number;
    amount: number;
    comment: string;
    sourceId: number;
  };
}

export interface PayRequestPayload {
  amount: number;
  sourceId: number;
  tagsRequest?: { name: string }[];
  requestMoneyId: number;
}

// POST - Yangi money request yaratish
export const createMoneyRequest = async (data: MoneyRequestCreateRequest) => {
  const res = await api.post("/requisitions", data);
  return res.data;
};

// POST - Accountant pay requisition (Берилди)
export const payRequisition = async (
  requisitionId: number,
  payload: PayRequestPayload
) => {
  const res = await api.post(`/accountant/requisitions/${requisitionId}/pay`, payload);
  return res.data;
};

// GET - Request money details
export interface RequestMoneyDetailWork {
  id: number;
  username: string;
  phoneNumber: string;
  workType: string;
  totalAmount: number;
  madeAmount: number;
  restAmount: number;
  requestAmount: number;
  moneyType: string;
}

export interface RequestMoneyDetailResponse {
  data: {
    works: RequestMoneyDetailWork[];
  };
  message: string | null;
  statusCode: number;
  metadata: unknown;
}

export const getRequestMoneyDetails = async (
  requestMoneyId: number
): Promise<RequestMoneyDetailResponse> => {
  const res = await api.get<RequestMoneyDetailResponse>(
    `/accountant/requisitions/request-moneys/${requestMoneyId}`
  );
  return res.data;
};

// POST - Accountant pay by works from details modal
export interface RequestMoneyPayItem {
  amount: number;
  sourceId: number;
}

export const payRequestMoneyDetails = async (
  requestMoneyId: number,
  items: RequestMoneyPayItem[]
) => {
  const res = await api.post(
    `/accountant/requisitions/request-moneys/${requestMoneyId}/pay`,
    items
  );
  return res.data;
};
