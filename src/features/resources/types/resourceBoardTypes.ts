export type ResourceRequisitionStatus = 'ACCEPTED' | string;

export interface ResourceRequisition {
  id: number;
  comment: string | null;
  date: string | null;
  count: number;
  status: ResourceRequisitionStatus;
}

export interface ResourceRequisitionListMetadata {
  page: number;
  size: number;
  total: number;
}

export interface ResourceRequisitionListResponse {
  data: ResourceRequisition[];
  message: string | null;
  statusCode: number;
  metadata: ResourceRequisitionListMetadata;
}

export type ResourceRequisitionItemStatus = 'PENDING' | 'ASSIGNED' | 'DONE' | string;

export interface ResourceRequisitionItem {
  id: number;
  name: string;
  unit: string;
  imageUrl: string;
  requestAmount: number;
  madeAmount: number;
  status: ResourceRequisitionItemStatus;
}

export interface ResourceRequisitionItemsGroups {
  request: ResourceRequisitionItem[];
  pending: ResourceRequisitionItem[];
  done: ResourceRequisitionItem[];
}

export interface ResourceRequisitionItemsResponse {
  data: ResourceRequisitionItemsGroups;
  message: string | null;
  statusCode: number;
  metadata: null;
}


