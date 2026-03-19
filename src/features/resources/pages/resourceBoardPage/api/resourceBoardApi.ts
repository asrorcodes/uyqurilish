import { api } from "@/shared/lib/axios";
import type {
  ResourceRequisitionListResponse,
  ResourceRequisitionItemsResponse,
  ResourceRequisitionItemDetailResponse,
} from "../types";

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

// GET archived resource requisitions (showArchived true bo'lganda)
export const getArchivedResourceRequisitions = async (
  page = 0,
  size = 50,
  search?: string,
): Promise<ResourceRequisitionListResponse> => {
  const params = new URLSearchParams({
    page: page.toString(),
    size: size.toString(),
    status: "ARCHIVED",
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
  search?: string,
): Promise<ResourceRequisitionItemsResponse> => {
  const params = new URLSearchParams();

  if (search && search.trim()) {
    params.append("search", search.trim());
  }

  const queryString = params.toString();
  const url = `/resource-requisitions/${id}/items${queryString ? `?${queryString}` : ""}`;

  const res = await api.get<ResourceRequisitionItemsResponse>(url);
  return res.data;
};

/**
 * GET single item detail by ID.
 * Used by MoveToPendingModal (Edit/View): counterpartyId, unitPrice, madeAmount, requestAmount, etc.
 * Response: { data: { id, name, requestAmount, unit, madeAmount, imageUrl, counterpartyName, counterpartyId, unitPrice }, message, statusCode, metadata?, time? }
 */
export const getResourceRequisitionItemDetail = async (
  itemId: number,
): Promise<ResourceRequisitionItemDetailResponse> => {
  const res = await api.get<ResourceRequisitionItemDetailResponse>(
    `/resource-requisitions/items/${itemId}`,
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
  convertUnit?: string | null;
  convertType?: "PLAN_TO_SUPPLIER" | "SUPPLIER_TO_PLAN" | null;
  convertAmount?: number | null;
}

export const moveItemToPending = async (
  data: MoveToPendingRequest,
): Promise<void> => {
  await api.put("/resource-requisitions/items", data);
};

// PATCH - Move item from Pending to Done (status change only)
export const moveItemToDone = async (
  itemId: number,
  status: "PENDING" | "ACCEPTED" | "DONE" | "SEND" = "ACCEPTED",
): Promise<void> => {
  await api.patch(
    `/resource-requisitions/items/${itemId}/status?status=${status}&id=${itemId}`,
  );
};

// PATCH - Accept pending item (status = ACCEPTED)
export const acceptPendingItem = async (itemId: number): Promise<void> => {
  await api.patch(
    `/resource-requisitions/items/${itemId}/status?status=ACCEPTED&id=${itemId}`,
  );
};

// PATCH - Reject pending item (status = REJECTED)
export const rejectPendingItem = async (itemId: number): Promise<void> => {
  await api.patch(
    `/resource-requisitions/items/${itemId}/status?status=REJECTED&id=${itemId}`,
  );
};

// PATCH - Archive requisition item (status = ARCHIVED)
// Note: This archives the entire requisition, not just a single item
export const archiveRequisitionItem = async (
  requisitionId: number,
): Promise<void> => {
  await api.patch(
    `/resource-requisitions/${requisitionId}/status?status=ARCHIVED`,
  );
};

// DELETE - Delete a ResourceRequisition by ID
export const deleteRequisition = async (id: number): Promise<void> => {
  await api.delete(`/resource-requisitions/${id}`);
};
