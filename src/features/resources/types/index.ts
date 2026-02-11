export type ResourceStatus = 'PENDING' | 'ASSIGNED' | 'DONE';

export interface ResourceRequest {
  id: number;
  title: string;
  date: string;
  requestsCount: number;
  status: ResourceStatus;
  items?: ResourceItem[];
  isExpanded?: boolean;
}

export interface ResourceItem {
  id: number;
  name: string;
  neededQuantity: number;
  neededQuantityUnit: string;
  givenQuantity?: number;
  unitPrice?: number;
  vendor?: string;
  progress?: string; // e.g., "50/50"
  cost?: number;
  icon?: 'box' | 'wrench';
}

