/**
 * ViewCreatedWorkModal uchun API.
 */
export {
  getCreatedWorkDetail,
  getRequiredResourcesForCreatedWork,
  getWorkOrderResourcesByRequiredWorkId,
  consumeResourcesToWorkOrder,
  getWorkReportByRequiredWorkId,
  uploadWorkOrderDocument,
  type CreatedWorkDetail,
  type RequiredResourceItem,
  type WorkOrderResourceHistoryItem,
  type Files,
} from "../../../../api/boardApi";
