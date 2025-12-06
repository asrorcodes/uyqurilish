export interface CreateTariffRequest {
  id: number | null;
  comment: string;
  name: string;
  cost: number;
  status: string;
}

export interface TariffItem {
  id: number;
  createdAt: string;
  updatedAt: string;
  comment: string;
  name: string;
  cost: number;
  status: string | 'ACTIVE' | 'INACTIVE';
}

export interface TariffResponse {
  data: TariffItem;
  message: string;
  statusCode: number;
  metadata: Metadata;
}

export interface UpdateTariffRequest extends CreateTariffRequest {}

export interface Metadata {
  page: number;
  size: number;
  total: number;
}
