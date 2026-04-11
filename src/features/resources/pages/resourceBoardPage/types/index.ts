export type ResourceRequisitionStatus = "ACCEPTED" | string;

export interface ResourceRequisition {
  id: number;
  comment: string | null;
  date: string | null;
  count: number;
  status: ResourceRequisitionStatus;
  buildingName: string;
  createdAt?: string | null;
}

export interface ResourceRequisitionListMetadataOther {
  type: "REQUESTS" | "IN_PROGRESS" | "SEND" | "DONE";
  count: number;
}

export interface ResourceRequisitionListMetadata {
  page: number;
  size: number;
  total: number;
  other?: ResourceRequisitionListMetadataOther[];
}

export interface ResourceRequisitionListResponse {
  data: ResourceRequisition[];
  message: string | null;
  statusCode: number;
  metadata: ResourceRequisitionListMetadata;
}

export type ResourceRequisitionItemStatus =
  | "PENDING"
  | "ASSIGNED"
  | "DONE"
  | string;

export interface ResourceRequisitionItem {
  id: number;
  name: string;
  unit: string;
  imageUrl: string;
  requestAmount: number;
  madeAmount: number;
  planPrice: number;
  unitPrice: number;
  status: ResourceRequisitionItemStatus;
  comment: string;
  moneyType: string | null;
}

export interface ResourceRequisitionColumnPermissions {
  made_resources?: boolean;
  to_send?: boolean;
  to_accepted?: boolean;
  to_rejected?: boolean;
}

export interface ResourceRequisitionItemsColumn {
  items: ResourceRequisitionItem[];
  permissions: ResourceRequisitionColumnPermissions | null;
}

export interface ResourceRequisitionItemsGroups {
  request: ResourceRequisitionItemsColumn;
  inProgress: ResourceRequisitionItemsColumn;
  send: ResourceRequisitionItemsColumn;
  done: ResourceRequisitionItemsColumn;
}

export interface ResourceRequisitionItemsResponse {
  data: ResourceRequisitionItemsGroups;
  message: string | null;
  statusCode: number;
  metadata: null;
}

export interface ResourceRequisitionItemDetail {
  id: number;
  name: string;
  unit: string;
  imageUrl: string;
  requestAmount: number;
  madeAmount: number;
  counterpartyName?: string | null;
  counterpartyId?: number | null;
  unitPrice?: number | null;
  planPrice?: number | null;
}

export interface ResourceRequisitionItemDetailResponse {
  data: ResourceRequisitionItemDetail;
  message: string | null;
  statusCode: number;
  metadata: null;
  time?: string;
}

export type ResourceRequisitionWithUI = ResourceRequisition & {
  isExpanded?: boolean;
  groups?: ResourceRequisitionItemsGroups;
};

export type ColumnStatus = "request" | "inProgress" | "send" | "done";

export interface ResourceRequestPermission {
  isMadeResources?: boolean;
  isUpdateChildStatus?: boolean;
  isCreate?: boolean;
  isDelete?: boolean;
  isUpdateStatus?: boolean;
  isUpdate?: boolean;
}

export interface PermissionItem {
  name: string;
  permission: ResourceRequestPermission;
}

export interface PermissionsResponse {
  data: PermissionItem[];
  message: string | null;
  statusCode: number;
  metadata: null;
}
