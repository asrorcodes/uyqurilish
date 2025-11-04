import { api } from "@/shared/lib/axios";

export interface MoneyRequestBody {
  amount: number;
  moneyTypeId: number;
}

export const createMoneyRequest = async (
  requisitionId: number,
  sourceId: number,
  body: MoneyRequestBody
) => {
  const res = await api.post(
    `/requisitions/moneys/requests?requisitionId=${requisitionId}&sourceId=${sourceId}`,
    body
  );
  return res.data;
};


