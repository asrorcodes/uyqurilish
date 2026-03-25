// Types aligned with the inventory history API response.

export interface InventoryHistoryItem {
  id: number;
  date: string;
  resourceType: string;
  code: string | null;
  unit: string | null;
  amount: number | null;
  price: number | null;
  total: number | null;
  comment: string | null;
  supplier: string | null;
  counterparty: string | null;
}

export interface InventoryHistoryMetadata {
  page?: number;
  size?: number;
  total?: number;
  [key: string]: any;
}

export interface InventoryHistoryResponse {
  data: InventoryHistoryItem[];
  message: string | null;
  statusCode: number;
  metadata: InventoryHistoryMetadata;
  time?: string;
}

export interface InventoryHistoryParams {
  page?: number;
  size?: number;
  search?: string;
  buildingIds?: number[];
  counterPartyIds?: number[];
  from?: string | null;
  to?: string | null;
  sort?: string[];
}
