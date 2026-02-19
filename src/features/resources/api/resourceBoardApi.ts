import { api } from "@/shared/lib/axios";
import type {
  ResourceRequisitionListResponse,
  ResourceRequisitionItemsResponse,
} from "../types/resourceBoardTypes";

// GET list of resource requisitions (dropdown rows)
export const getResourceRequisitions = async (
  page = 0,
  size = 10,
  search?: string,
): Promise<ResourceRequisitionListResponse> => {
  const params = new URLSearchParams({
    page: page.toString(),
    size: size.toString(),
  });

  if (search && search.trim()) {
    params.append("search", search.trim());
  }

  const res = await api.get<ResourceRequisitionListResponse>(
    `/resource-requisitions?${params.toString()}`,
  );
  return res.data;
};

// GET items for a single requisition (dropdown inner values)
export const getResourceRequisitionItems = async (
  id: number,
): Promise<ResourceRequisitionItemsResponse> => {
  const res = await api.get<ResourceRequisitionItemsResponse>(
    `/resource-requisitions/${id}/items`,
  );
  return res.data;
};

// PUT - Move item from Request to Pending (with vendor assignment)
export interface MoveToPendingRequest {
  id: number;
  amount: number;
  moneyTypeId: number;
  price: number;
  sourceId: number;
}

export const moveItemToPending = async (
  data: MoveToPendingRequest,
): Promise<void> => {
  await api.put("/resource-requisitions/items", data);
};

// PATCH - Move item from Pending to Done (status change only)
export const moveItemToDone = async (
  itemId: number,
  status: "PENDING" | "ACCEPTED" | "DONE" = "ACCEPTED",
): Promise<void> => {
  await api.patch(
    `/resource-requisitions/items/${itemId}/status?status=${status}&id=${itemId}`,
  );
};

export const getResourceTypeById = async (id: number) => {
  const res = await api.get(`/resources/types/${id}`);
  return res.data.data;
};
