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
  comment?: string;
}

// POST - Yangi money request yaratish
export const createMoneyRequest = async (data: MoneyRequestCreateRequest) => {
  const res = await api.post("/requisitions", data);
  return res.data;
};

// POST - Accountant pay requisition (Берилди)
export const payRequisition = async (
  requisitionId: number,
  payload: PayRequestPayload,
) => {
  const res = await api.post(
    `/accountant/requisitions/${requisitionId}/pay`,
    payload,
  );
  return res.data;
};

// GET - Request money details (bir xil endpoint, type bo‘yicha items tuzilishi farq qiladi)
export interface RequestMoneyDetailItemCounterParty {
  id: number;
  name: string;
  totalAmount: number;
  madeAmount: number | null;
  restAmount: number;
  requestAmount: number;
  moneyType: string;
  madeComment: string | null;
}

export interface RequestMoneyDetailItemWorkOrder {
  id: number;
  username: string;
  phoneNumber: string;
  workType: string;
  totalAmount: number;
  madeAmount: number | null;
  restAmount: number;
  requestAmount: number;
  moneyType: string;
  madeComment: string | null;
}

export type RequestMoneyDetailItem =
  | RequestMoneyDetailItemCounterParty
  | RequestMoneyDetailItemWorkOrder;

export type RequestMoneyDetailType = "WORK_ORDER" | "COUNTER_PARTY";

export interface RequestMoneyDetailResponse {
  data: {
    items: RequestMoneyDetailItem[];
    type: RequestMoneyDetailType;
    requestComment: string | null;
    madeComment: string | null;
  };
  message: string | null;
  statusCode: number;
  metadata: unknown;
}

export const getRequestMoneyDetails = async (
  requestMoneyId: number,
): Promise<RequestMoneyDetailResponse> => {
  const res = await api.get<RequestMoneyDetailResponse>(
    `/accountant/requisitions/request-moneys/${requestMoneyId}`,
  );
  return res.data;
};

// POST - Accountant pay by works/details items
export interface RequestMoneyPayItem {
  amount: number;
  sourceId: number; // item id (work yoki counter-party qator)
  comment?: string; // ixtiyoriy
}

export const payRequestMoneyDetails = async (
  requestMoneyId: number,
  items: RequestMoneyPayItem[],
) => {
  const res = await api.post(
    `/accountant/requisitions/request-moneys/${requestMoneyId}/pay`,
    items,
  );
  return res.data;
};
