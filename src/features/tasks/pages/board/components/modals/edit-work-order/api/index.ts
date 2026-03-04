/**
 * EditWorkOrderModal uchun API.
 */
export { api } from "@/shared/lib/axios";
export {
  getWorkOrder,
  updateWorkOrder,
  getWorkOrderResources,
  getWorkOrderPrePayments,
  updateWorkStatus,
  payWorkOrder,
  returnResources,
  consumeResourcesToWorkOrder,
  getResourceSelections,
  getResourcesByTypeIds,
  getSelectionsResources,
  putPlanResources,
  postResourceType,
  uploadWorkOrderDocument,
  type UpdateWorkOrderRequest,
  type WorkOrderDetail,
  type WorkOrderResourceHistoryItem,
  type PrePaymentItem,
  type Files,
  type PayWorkOrderRequest,
  type ReturnResourceRequest,
  type ResourceSelectionItem,
  type CreateResourceTypeRequest,
  type SelectionsResourceItem,
} from "../../../../api/boardApi";
