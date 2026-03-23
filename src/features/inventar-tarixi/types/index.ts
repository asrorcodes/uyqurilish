// InventarTarixi - haqiqiy API response tipiga qarab

export interface InventarTarixiItem {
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

export interface InventarTarixiMetadata {
  page?: number;
  size?: number;
  total?: number;
  [key: string]: any;
}

export interface InventarTarixiResponse {
  data: InventarTarixiItem[];
  message: string | null;
  statusCode: number;
  metadata: InventarTarixiMetadata;
  time?: string;
}

export interface InventarTarixiParams {
  page?: number;
  size?: number;
  search?: string;
  buildingIds?: number[];
  counterPartyIds?: number[];
  from?: string | null;
  to?: string | null;
  sort?: string[];
}
